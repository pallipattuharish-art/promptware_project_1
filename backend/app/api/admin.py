"""Admin dashboard APIs: analytics, user/role management, audit logs, AI monitoring."""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import RoleUpdate
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/analytics")
def get_analytics(
    start_date: Optional[str] = Query(default=None),
    end_date: Optional[str] = Query(default=None),
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    em_query = sb.table("emergencies").select("*")
    if start_date:
        em_query = em_query.gte("created_at", start_date)
    if end_date:
        em_query = em_query.lte("created_at", f"{end_date}T23:59:59Z")
    emergencies = em_query.execute().data or []

    requests = sb.table("emergency_requests").select("id, status, urgency").execute().data or []
    resources = sb.table("resources").select("quantity, reserved_quantity, reorder_threshold, category").execute().data or []
    orders = sb.table("supply_orders").select("id, status, total_amount").execute().data or []
    vehicles = sb.table("vehicles").select("id, status").execute().data or []
    deliveries = sb.table("deliveries").select("id, status, created_at").execute().data or []

    active_emergencies = [e for e in emergencies if e.get("status") == "active"]
    people_requiring_assistance = sum(e.get("affected_people", 0) for e in active_emergencies)
    available_supplies = sum(
        max(0, (r.get("quantity", 0) - r.get("reserved_quantity", 0))) for r in resources
    )
    low_stock_count = sum(
        1 for r in resources
        if (r.get("quantity", 0) - r.get("reserved_quantity", 0)) <= r.get("reorder_threshold", 20)
    )
    pending_orders = sum(1 for o in orders if o.get("status") in ("pending_approval", "approved"))
    active_vehicles = sum(1 for v in vehicles if v.get("status") in ("assigned", "in_transit"))
    successful_deliveries = sum(1 for d in deliveries if d.get("status") == "delivered")

    daily_counts: dict = {}
    for e in emergencies:
        day = str(e.get("created_at", ""))[:10]
        if day:
            daily_counts[day] = daily_counts.get(day, 0) + 1
    daily_incidents = [{"date": k, "count": v} for k, v in sorted(daily_counts.items())]

    return {
        "kpis": {
            "active_emergencies": len(active_emergencies),
            "people_requiring_assistance": people_requiring_assistance,
            "available_relief_supplies": available_supplies,
            "pending_orders": pending_orders,
            "active_vehicles": active_vehicles,
            "successful_deliveries": successful_deliveries,
            "low_stock_alerts": low_stock_count,
            "pending_sos_requests": sum(1 for r in requests if r.get("status") in ("Submitted", "Under Review")),
        },
        "emergencies_by_category": _group_count(emergencies, "category"),
        "emergencies_by_region": _group_count(emergencies, "region"),
        "daily_incidents": daily_incidents,
        "resources_by_category": _group_sum(resources, "category", "quantity"),
        "deliveries_by_status": _group_count(deliveries, "status"),
        "orders_by_status": _group_count(orders, "status"),
    }


def _group_count(rows: list, key: str) -> list:
    counts = {}
    for row in rows:
        k = row.get(key, "Unknown")
        counts[k] = counts.get(k, 0) + 1
    return [{"name": k, "value": v} for k, v in counts.items()]


def _group_sum(rows: list, key: str, value_key: str) -> list:
    totals = {}
    for row in rows:
        k = row.get(key, "Unknown")
        totals[k] = totals.get(k, 0) + (row.get(value_key) or 0)
    return [{"name": k, "value": v} for k, v in totals.items()]


@router.get("/users")
def list_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    user: AuthenticatedUser = Depends(require_roles("admin")),
):
    sb = require_supabase()
    query = sb.table("profiles").select("*", count="exact").order("created_at", desc=True)
    if role:
        query = query.eq("role", role)
    if search:
        query = query.or_(f"email.ilike.%{search}%,full_name.ilike.%{search}%")
    start = (page - 1) * page_size
    res = query.range(start, start + page_size - 1).execute()
    return {"items": res.data or [], "total": res.count or 0, "page": page, "page_size": page_size}


@router.put("/users/{target_user_id}/role")
def update_user_role(
    target_user_id: str,
    payload: RoleUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(require_roles("admin")),
):
    sb = require_supabase()
    res = (
        sb.table("profiles")
        .update({"role": payload.role})
        .eq("id", target_user_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="User not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="user_role_updated",
        entity_type="profiles",
        entity_id=target_user_id,
        details={"new_role": payload.role},
        ip_address=get_client_ip(request),
    )
    return {"item": res.data[0]}


@router.get("/audit-logs")
def list_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=30, ge=1, le=100),
    user: AuthenticatedUser = Depends(require_roles("admin")),
):
    sb = require_supabase()
    start = (page - 1) * page_size
    res = (
        sb.table("audit_logs")
        .select("*", count="exact")
        .order("created_at", desc=True)
        .range(start, start + page_size - 1)
        .execute()
    )
    return {"items": res.data or [], "total": res.count or 0, "page": page, "page_size": page_size}


@router.get("/ai-runs")
def list_ai_runs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    user: AuthenticatedUser = Depends(require_roles("admin", "emergency_responder", "logistics_coordinator")),
):
    sb = require_supabase()
    start = (page - 1) * page_size
    res = (
        sb.table("ai_agent_runs")
        .select("*", count="exact")
        .order("created_at", desc=True)
        .range(start, start + page_size - 1)
        .execute()
    )
    return {"items": res.data or [], "total": res.count or 0, "page": page, "page_size": page_size}
