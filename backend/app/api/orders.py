"""Supply orders endpoints with human approval and supplier response workflow."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import OrderCreate, OrderSupplierAction
from app.services.audit_service import create_notification, record_audit_log

router = APIRouter(prefix="/orders", tags=["Supply Orders"])


@router.get("")
def list_orders(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    query = sb.table("supply_orders").select("*, order_items(*)", count="exact").order("created_at", desc=True)

    if user.role == "supplier":
        sup = sb.table("suppliers").select("id").eq("owner_id", user.id).execute()
        sup_ids = [s["id"] for s in (sup.data or [])]
        if not sup_ids:
            return {"items": [], "total": 0, "page": page, "page_size": page_size}
        query = query.in_("supplier_id", sup_ids)

    if status_filter:
        query = query.eq("status", status_filter)

    start = (page - 1) * page_size
    res = query.range(start, start + page_size - 1).execute()
    return {"items": res.data or [], "total": res.count or 0, "page": page, "page_size": page_size}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_order(
    payload: OrderCreate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    total_amount = sum(item.quantity * item.unit_price for item in payload.items)
    order_res = (
        sb.table("supply_orders")
        .insert(
            {
                "emergency_id": payload.emergency_id,
                "supplier_id": payload.supplier_id,
                "requested_by": user.id,
                "status": "pending_approval",
                "total_amount": round(total_amount, 2),
                "notes": payload.notes,
                "is_simulated": payload.is_simulated,
            }
        )
        .execute()
    )
    order = (order_res.data or [None])[0]
    if not order:
        raise HTTPException(status_code=500, detail="Failed to create supply order.")

    items_payload = [
        {
            "order_id": order["id"],
            "resource_id": item.resource_id,
            "item_name": item.item_name,
            "quantity": item.quantity,
            "unit_price": item.unit_price,
        }
        for item in payload.items
    ]
    sb.table("order_items").insert(items_payload).execute()

    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="order_created",
        entity_type="supply_orders",
        entity_id=order["id"],
        details={"total_amount": total_amount},
        ip_address=get_client_ip(request),
    )
    return {"item": order}


@router.post("/{order_id}/approve")
def approve_order(
    order_id: str,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("logistics_coordinator", "admin")),
):
    """Human-in-the-loop approval required before dispatching an order to a supplier."""
    sb = require_supabase()
    res = (
        sb.table("supply_orders")
        .update({"status": "approved", "approved_by": user.id})
        .eq("id", order_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Order not found.")
    order = res.data[0]
    if order.get("supplier_id"):
        sup = sb.table("suppliers").select("owner_id").eq("id", order["supplier_id"]).limit(1).execute()
        if sup.data:
            create_notification(
                notif_type="supplier_acceptance",
                title="New Approved Supply Order",
                message=f"Order {order_id[:8]} has been approved and awaits your acceptance.",
                recipient_id=sup.data[0]["owner_id"],
                metadata={"order_id": order_id},
            )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="order_approved",
        entity_type="supply_orders",
        entity_id=order_id,
        ip_address=get_client_ip(request),
    )
    return {"item": order}


@router.post("/{order_id}/respond")
def supplier_respond_order(
    order_id: str,
    payload: OrderSupplierAction,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("supplier", "logistics_coordinator", "admin")),
):
    sb = require_supabase()
    existing = sb.table("supply_orders").select("*").eq("id", order_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Order not found.")
    order = existing.data[0]

    if user.role == "supplier":
        sup = sb.table("suppliers").select("id").eq("owner_id", user.id).execute()
        sup_ids = {s["id"] for s in (sup.data or [])}
        if order.get("supplier_id") not in sup_ids:
            raise HTTPException(status_code=403, detail="Not authorized to respond to this order.")

    res = (
        sb.table("supply_orders")
        .update({"status": payload.action, "notes": payload.notes or order.get("notes")})
        .eq("id", order_id)
        .execute()
    )
    create_notification(
        notif_type="supplier_acceptance",
        title=f"Order {payload.action.title()}",
        message=f"Supply order {order_id[:8]} was marked '{payload.action}'.",
        target_role="logistics_coordinator",
        metadata={"order_id": order_id, "status": payload.action},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action=f"order_{payload.action}",
        entity_type="supply_orders",
        entity_id=order_id,
        ip_address=get_client_ip(request),
    )
    return {"item": (res.data or [None])[0]}
