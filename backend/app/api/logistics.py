"""Logistics, Vehicles, Deliveries, and Google Maps Route endpoints."""

from datetime import datetime, timezone
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import DeliveryCreate, DeliveryLocationUpdate, RouteRequest, VehicleCreate
from app.services.audit_service import create_notification, record_audit_log
from app.services.maps_service import compute_routes

router = APIRouter(tags=["Logistics & Vehicles"])


@router.get("/vehicles")
def list_vehicles(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    vehicle_type: Optional[str] = None,
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    query = sb.table("vehicles").select("*").order("created_at", desc=True)
    if status_filter:
        query = query.eq("status", status_filter)
    if vehicle_type:
        query = query.eq("vehicle_type", vehicle_type)
    res = query.execute()
    return {"items": res.data or []}


@router.post("/vehicles", status_code=status.HTTP_201_CREATED)
def create_vehicle(
    payload: VehicleCreate,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("logistics_coordinator", "admin")),
):
    sb = require_supabase()
    data = payload.model_dump()
    if data.get("latitude") is not None and data.get("longitude") is not None:
        data["last_location_at"] = datetime.now(timezone.utc).isoformat()
    res = sb.table("vehicles").insert(data).execute()
    created = (res.data or [None])[0]
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="vehicle_registered",
        entity_type="vehicles",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.get("/deliveries")
def list_deliveries(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    query = sb.table("deliveries").select("*").order("created_at", desc=True)
    if status_filter:
        query = query.eq("status", status_filter)
    res = query.execute()
    return {"items": res.data or []}


@router.post("/deliveries", status_code=status.HTTP_201_CREATED)
def create_delivery(
    payload: DeliveryCreate,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("logistics_coordinator", "admin")),
):
    sb = require_supabase()
    data = payload.model_dump()
    data["coordinator_id"] = user.id
    if data.get("estimated_arrival"):
        data["estimated_arrival"] = data["estimated_arrival"].isoformat()

    res = sb.table("deliveries").insert(data).execute()
    created = (res.data or [None])[0]

    if payload.vehicle_id:
        sb.table("vehicles").update({"status": "assigned"}).eq("id", payload.vehicle_id).execute()

    create_notification(
        notif_type="vehicle_dispatch",
        title="Delivery Scheduled",
        message=f"Relief delivery scheduled from {payload.origin_address} to {payload.destination_address}.",
        target_role="emergency_responder",
        metadata={"delivery_id": created["id"] if created else None},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="delivery_created",
        entity_type="deliveries",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.post("/deliveries/{delivery_id}/location")
def update_delivery_location(
    delivery_id: str,
    payload: DeliveryLocationUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("logistics_coordinator", "emergency_responder", "admin")
    ),
):
    """Record verified GPS checkpoint and optionally update delivery status (never fabricated)."""
    sb = require_supabase()
    existing = sb.table("deliveries").select("*").eq("id", delivery_id).limit(1).execute()
    if not existing.data:
        raise HTTPException(status_code=404, detail="Delivery not found.")
    delivery = existing.data[0]

    now_iso = datetime.now(timezone.utc).isoformat()
    sb.table("delivery_locations").insert(
        {
            "delivery_id": delivery_id,
            "latitude": payload.latitude,
            "longitude": payload.longitude,
            "location_label": payload.location_label,
            "recorded_at": now_iso,
        }
    ).execute()

    updates = {}
    if payload.status:
        updates["status"] = payload.status
        if payload.status == "delivered":
            updates["actual_arrival"] = now_iso
    if payload.delay_reason:
        updates["delay_reason"] = payload.delay_reason

    if updates:
        sb.table("deliveries").update(updates).eq("id", delivery_id).execute()

    if delivery.get("vehicle_id"):
        v_updates = {
            "latitude": payload.latitude,
            "longitude": payload.longitude,
            "current_location": payload.location_label or "En route",
            "last_location_at": now_iso,
        }
        if payload.status == "delivered":
            v_updates["status"] = "available"
        elif payload.status == "in_transit":
            v_updates["status"] = "in_transit"
        sb.table("vehicles").update(v_updates).eq("id", delivery["vehicle_id"]).execute()

    if payload.status == "delayed":
        create_notification(
            notif_type="delivery_delay",
            title="Delivery Delayed",
            message=payload.delay_reason or f"Delivery {delivery_id[:8]} reported a delay.",
            target_role="logistics_coordinator",
            metadata={"delivery_id": delivery_id},
        )
    elif payload.status == "delivered":
        create_notification(
            notif_type="completed_delivery",
            title="Delivery Completed",
            message=f"Delivery {delivery_id[:8]} arrived at {delivery['destination_address']}.",
            target_role="emergency_responder",
            metadata={"delivery_id": delivery_id},
        )

    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="delivery_location_updated",
        entity_type="deliveries",
        entity_id=delivery_id,
        ip_address=get_client_ip(request),
    )
    return {"recorded": True, "recorded_at": now_iso}


@router.post("/logistics/routes")
async def calculate_routes(
    payload: RouteRequest,
    user: AuthenticatedUser = Depends(get_current_user),
):
    return await compute_routes(
        origin_lat=payload.origin_lat,
        origin_lng=payload.origin_lng,
        dest_lat=payload.dest_lat,
        dest_lng=payload.dest_lng,
        avoid_tolls=payload.avoid_tolls,
    )


@router.get("/logistics/responder-locations")
def list_responder_locations(
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    """Return authorized responder locations with stale detection (>10 minutes)."""
    sb = require_supabase()
    res = (
        sb.table("responder_locations")
        .select("*, profiles(full_name, email, role)")
        .eq("is_sharing", True)
        .execute()
    )
    now = datetime.now(timezone.utc)
    items = []
    for row in res.data or []:
        rec_at = row.get("recorded_at")
        is_stale = True
        if rec_at:
            try:
                dt = datetime.fromisoformat(str(rec_at).replace("Z", "+00:00"))
                is_stale = (now - dt).total_seconds() > 600
            except Exception:
                is_stale = True
        row["is_stale"] = is_stale
        items.append(row)
    return {"items": items}


@router.post("/logistics/responder-location")
def update_responder_location(
    payload: DeliveryLocationUpdate,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    """Persist authorized responder GPS coordinates in Supabase (never fabricated)."""
    sb = require_supabase()
    now_iso = datetime.now(timezone.utc).isoformat()
    record = {
        "responder_id": user.id,
        "latitude": payload.latitude,
        "longitude": payload.longitude,
        "is_sharing": True,
        "recorded_at": now_iso,
    }
    res = sb.table("responder_locations").upsert(record, on_conflict="responder_id").execute()
    return {"item": (res.data or [record])[0], "recorded_at": now_iso}


@router.post("/logistics/responder-location/stop")
def stop_responder_location(
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    sb.table("responder_locations").update({"is_sharing": False}).eq("responder_id", user.id).execute()
    return {"is_sharing": False}
