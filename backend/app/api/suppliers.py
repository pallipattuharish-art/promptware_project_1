"""Supplier management endpoints with owner-scoped authorization."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import SupplierCreate, SupplierUpdate
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.get("")
def list_suppliers(
    search: Optional[str] = None,
    region: Optional[str] = None,
    available_only: bool = False,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    query = sb.table("suppliers").select("*", count="exact").order("created_at", desc=True)
    if user.role == "supplier":
        query = query.eq("owner_id", user.id)
    if region:
        query = query.ilike("region", f"%{region}%")
    if available_only:
        query = query.eq("is_available", True)
    if search:
        query = query.or_(f"business_name.ilike.%{search}%,region.ilike.%{search}%")

    start = (page - 1) * page_size
    res = query.range(start, start + page_size - 1).execute()
    return {"items": res.data or [], "total": res.count or 0, "page": page, "page_size": page_size}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierCreate,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("supplier", "logistics_coordinator", "admin")),
):
    sb = require_supabase()
    data = payload.model_dump()
    data["owner_id"] = user.id
    data["is_verified"] = user.role in ("admin", "logistics_coordinator")

    res = sb.table("suppliers").insert(data).execute()
    created = (res.data or [None])[0]
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="supplier_created",
        entity_type="suppliers",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: str,
    payload: SupplierUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("supplier", "logistics_coordinator", "admin")),
):
    sb = require_supabase()
    existing = sb.table("suppliers").select("*").eq("id", supplier_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    supplier = existing.data[0]
    if user.role == "supplier" and supplier["owner_id"] != user.id:
        raise HTTPException(status_code=403, detail="You can only update your own supplier profile.")

    updates = payload.model_dump(exclude_none=True)
    if "is_verified" in updates and user.role != "admin":
        updates.pop("is_verified")

    res = sb.table("suppliers").update(updates).eq("id", supplier_id).execute()
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="supplier_updated",
        entity_type="suppliers",
        entity_id=supplier_id,
        details=updates,
        ip_address=get_client_ip(request),
    )
    return {"item": (res.data or [None])[0]}


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: str,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("admin")),
):
    sb = require_supabase()
    res = sb.table("suppliers").delete().eq("id", supplier_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Supplier not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="supplier_deleted",
        entity_type="suppliers",
        entity_id=supplier_id,
        ip_address=get_client_ip(request),
    )
    return {"deleted": True, "id": supplier_id}
