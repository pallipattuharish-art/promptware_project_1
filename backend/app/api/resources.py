"""Resource and Inventory Management endpoints with atomic stock reservation."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.core.security import AuthenticatedUser, get_client_ip, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import ResourceCreate, ResourceReserveRequest, ResourceUpdate
from app.services.audit_service import create_notification, record_audit_log

router = APIRouter(prefix="/resources", tags=["Resources"])


@router.get("")
def list_resources(
    search: Optional[str] = None,
    category: Optional[str] = None,
    location: Optional[str] = None,
    low_stock_only: bool = False,
    sort_by: str = "quantity",
    sort_order: str = "asc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
):
    sb = require_supabase()
    query = sb.table("resources").select("*", count="exact")
    if category:
        query = query.eq("category", category)
    if location:
        query = query.ilike("location", f"%{location}%")
    if search:
        query = query.or_(f"name.ilike.%{search}%,location.ilike.%{search}%")

    allowed_sort = {"quantity", "name", "category", "created_at", "expiry_date"}
    col = sort_by if sort_by in allowed_sort else "quantity"
    query = query.order(col, desc=(sort_order.lower() == "desc"))

    start = (page - 1) * page_size
    res = query.range(start, start + page_size - 1).execute()
    items = res.data or []
    if low_stock_only:
        items = [
            i for i in items
            if (i.get("quantity", 0) - i.get("reserved_quantity", 0)) <= i.get("reorder_threshold", 20)
        ]
    return {"items": items, "total": res.count or len(items), "page": page, "page_size": page_size}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_resource(
    payload: ResourceCreate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("supplier", "emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    data = payload.model_dump()
    if data.get("expiry_date"):
        data["expiry_date"] = data["expiry_date"].isoformat()

    res = sb.table("resources").insert(data).execute()
    created = (res.data or [None])[0]
    if created:
        sb.table("inventory_movements").insert(
            {
                "resource_id": created["id"],
                "movement_type": "restock",
                "quantity_delta": created["quantity"],
                "actor_id": user.id,
                "notes": "Initial stock entry",
            }
        ).execute()
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="resource_created",
        entity_type="resources",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.put("/{resource_id}")
def update_resource(
    resource_id: str,
    payload: ResourceUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("supplier", "emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    updates = payload.model_dump(exclude_none=True)
    if "expiry_date" in updates and updates["expiry_date"] is not None:
        updates["expiry_date"] = updates["expiry_date"].isoformat()
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided for update.")

    res = sb.table("resources").update(updates).eq("id", resource_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Resource not found.")
    updated = res.data[0]
    if (updated["quantity"] - updated["reserved_quantity"]) <= updated["reorder_threshold"]:
        create_notification(
            notif_type="low_inventory",
            title=f"Low Stock Alert: {updated['name']}",
            message=f"Available units fell to {updated['quantity'] - updated['reserved_quantity']} at {updated['location']}.",
            target_role="logistics_coordinator",
            metadata={"resource_id": resource_id},
        )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="resource_updated",
        entity_type="resources",
        entity_id=resource_id,
        details=updates,
        ip_address=get_client_ip(request),
    )
    return {"item": updated}


@router.post("/{resource_id}/reserve")
def reserve_resource(
    resource_id: str,
    payload: ResourceReserveRequest,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    """Atomically reserve stock using PostgreSQL row-level locking RPC."""
    sb = require_supabase()
    try:
        res = sb.rpc(
            "reserve_resource_stock",
            {
                "p_resource_id": resource_id,
                "p_quantity": payload.quantity,
                "p_actor_id": user.id,
                "p_reference_id": payload.reference_id,
                "p_notes": payload.notes,
            },
        ).execute()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="resource_reserved",
        entity_type="resources",
        entity_id=resource_id,
        details={"quantity": payload.quantity},
        ip_address=get_client_ip(request),
    )
    return {"item": res.data}


@router.delete("/{resource_id}")
def delete_resource(
    resource_id: str,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("logistics_coordinator", "admin")),
):
    sb = require_supabase()
    res = sb.table("resources").delete().eq("id", resource_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Resource not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="resource_deleted",
        entity_type="resources",
        entity_id=resource_id,
        ip_address=get_client_ip(request),
    )
    return {"deleted": True, "id": resource_id}
