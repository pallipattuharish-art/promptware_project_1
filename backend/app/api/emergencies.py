"""Emergencies, Citizen SOS requests, and Shelters endpoints."""

import hashlib
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import (
    EmergencyCreate,
    EmergencyRequestCreate,
    EmergencyRequestStatusUpdate,
    EmergencyUpdate,
)
from app.services.audit_service import create_notification, record_audit_log

router = APIRouter(prefix="/emergencies", tags=["Emergencies"])


@router.get("")
def list_emergencies(
    search: Optional[str] = None,
    category: Optional[str] = None,
    severity: Optional[str] = None,
    status_filter: Optional[str] = Query(default=None, alias="status"),
    region: Optional[str] = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
):
    sb = require_supabase()
    query = sb.table("emergencies").select("*", count="exact")
    if category:
        query = query.eq("category", category)
    if severity:
        query = query.eq("severity", severity)
    if status_filter:
        query = query.eq("status", status_filter)
    if region:
        query = query.ilike("region", f"%{region}%")
    if search:
        query = query.or_(f"title.ilike.%{search}%,description.ilike.%{search}%,region.ilike.%{search}%")

    allowed_sort = {"created_at", "severity", "affected_people", "status"}
    col = sort_by if sort_by in allowed_sort else "created_at"
    query = query.order(col, desc=(sort_order.lower() != "asc"))

    start = (page - 1) * page_size
    res = query.range(start, start + page_size - 1).execute()
    return {
        "items": res.data or [],
        "total": res.count or 0,
        "page": page,
        "page_size": page_size,
    }


@router.get("/shelters")
def list_shelters(region: Optional[str] = None):
    sb = require_supabase()
    query = sb.table("shelters").select("*").order("created_at", desc=True)
    if region:
        query = query.ilike("region", f"%{region}%")
    res = query.execute()
    return {"items": res.data or []}


@router.get("/requests")
def list_emergency_requests(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    query = sb.table("emergency_requests").select("*").order("created_at", desc=True)
    if user.role == "citizen":
        query = query.eq("citizen_id", user.id)
    if status_filter:
        query = query.eq("status", status_filter)
    res = query.execute()
    return {"items": res.data or []}


@router.post("/requests", status_code=status.HTTP_201_CREATED)
def submit_sos_request(
    payload: EmergencyRequestCreate,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    raw_sig = f"{user.id}:{payload.category}:{payload.description.strip().lower()[:120]}"
    dup_hash = hashlib.sha256(raw_sig.encode("utf-8")).hexdigest()[:32]

    existing = (
        sb.table("emergency_requests")
        .select("id, status")
        .eq("duplicate_hash", dup_hash)
        .in_("status", ["Submitted", "Under Review", "Verified", "Assigned", "In Progress"])
        .limit(1)
        .execute()
    )
    if existing.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A matching active SOS request was already submitted.",
        )

    data = payload.model_dump()
    data["citizen_id"] = user.id
    data["duplicate_hash"] = dup_hash
    if not payload.location_consent:
        data["latitude"] = None
        data["longitude"] = None

    res = sb.table("emergency_requests").insert(data).execute()
    created = (res.data or [None])[0]

    create_notification(
        notif_type="new_emergency",
        title=f"New SOS Request: {payload.category}",
        message=f"{payload.affected_people} people affected in {payload.region or 'unspecified region'}.",
        target_role="emergency_responder",
        metadata={"request_id": created["id"] if created else None},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="sos_submitted",
        entity_type="emergency_requests",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.patch("/requests/{request_id}/status")
def update_sos_status(
    request_id: str,
    payload: EmergencyRequestStatusUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    updates = {"status": payload.status}
    if payload.urgency:
        updates["urgency"] = payload.urgency

    res = sb.table("emergency_requests").update(updates).eq("id", request_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Emergency request not found.")

    updated_req = res.data[0]
    if payload.note:
        sb.table("emergency_updates").insert(
            {
                "request_id": request_id,
                "author_id": user.id,
                "message": payload.note,
                "status_change": payload.status,
            }
        ).execute()

    create_notification(
        notif_type="assigned_request",
        title=f"SOS Request {payload.status}",
        message=payload.note or f"Your SOS request status changed to {payload.status}.",
        recipient_id=updated_req["citizen_id"],
        metadata={"request_id": request_id, "status": payload.status},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="sos_status_updated",
        entity_type="emergency_requests",
        entity_id=request_id,
        details=updates,
        ip_address=get_client_ip(request),
    )
    return {"item": updated_req}


@router.post("/requests/{request_id}/accept")
def accept_sos_assignment(
    request_id: str,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    """Allow an authorized responder to accept an SOS assignment."""
    sb = require_supabase()
    res = (
        sb.table("emergency_requests")
        .update({"status": "Assigned", "assigned_responder_id": user.id})
        .eq("id", request_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Emergency request not found.")
    updated_req = res.data[0]
    sb.table("emergency_updates").insert(
        {
            "request_id": request_id,
            "author_id": user.id,
            "message": f"Responder {user.full_name or user.email} accepted the assignment.",
            "status_change": "Assigned",
        }
    ).execute()
    create_notification(
        notif_type="assigned_request",
        title="Responder Assigned to Your SOS",
        message=f"Authorized responder {user.full_name or user.email} accepted your request.",
        recipient_id=updated_req["citizen_id"],
        metadata={"request_id": request_id, "responder_id": user.id},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="sos_assignment_accepted",
        entity_type="emergency_requests",
        entity_id=request_id,
        ip_address=get_client_ip(request),
    )
    return {"item": updated_req}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_emergency(
    payload: EmergencyCreate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    data = payload.model_dump()
    data["reported_by"] = user.id
    res = sb.table("emergencies").insert(data).execute()
    created = (res.data or [None])[0]
    create_notification(
        notif_type="new_emergency",
        title=f"New {payload.severity.upper()} Emergency: {payload.title}",
        message=f"Category: {payload.category} | Region: {payload.region}",
        target_role="logistics_coordinator",
        metadata={"emergency_id": created["id"] if created else None},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="emergency_created",
        entity_type="emergencies",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.get("/{emergency_id}")
def get_emergency(emergency_id: str):
    sb = require_supabase()
    res = sb.table("emergencies").select("*").eq("id", emergency_id).limit(1).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Emergency not found.")
    return {"item": res.data[0]}


@router.put("/{emergency_id}")
def update_emergency(
    emergency_id: str,
    payload: EmergencyUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update.")
    res = sb.table("emergencies").update(updates).eq("id", emergency_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Emergency not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="emergency_updated",
        entity_type="emergencies",
        entity_id=emergency_id,
        details=updates,
        ip_address=get_client_ip(request),
    )
    return {"item": res.data[0]}


@router.delete("/{emergency_id}")
def delete_emergency(
    emergency_id: str,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("admin")),
):
    sb = require_supabase()
    res = sb.table("emergencies").delete().eq("id", emergency_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Emergency not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="emergency_deleted",
        entity_type="emergencies",
        entity_id=emergency_id,
        ip_address=get_client_ip(request),
    )
    return {"deleted": True, "id": emergency_id}
