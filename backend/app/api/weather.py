"""Verified Weather Alerts and Live Weather Provider endpoints."""

from typing import Literal, Optional
from fastapi import APIRouter, Depends, Query, Request, status
from pydantic import BaseModel, Field
from app.core.security import AuthenticatedUser, get_client_ip, require_roles
from app.core.supabase_client import get_supabase_admin, require_supabase
from app.services.audit_service import create_notification, record_audit_log
from app.services.weather_service import fetch_weather

router = APIRouter(prefix="/weather", tags=["Weather & Alerts"])


class WeatherAlertCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    region: str = Field(..., min_length=2, max_length=120)
    severity: Literal["low", "medium", "high", "critical"] = "medium"
    alert_type: Literal["forecast", "official_warning"] = "forecast"
    source: str = Field(..., min_length=2, max_length=120)
    description: str = Field(..., min_length=5, max_length=1500)
    is_simulated: bool = False


@router.get("/alerts")
def list_weather_alerts(region: Optional[str] = None):
    """Publicly readable verified weather/disaster alerts."""
    sb = get_supabase_admin()
    if sb is None:
        return {"items": [], "database_connected": False}
    query = (
        sb.table("weather_alerts")
        .select("*")
        .eq("is_active", True)
        .order("issued_at", desc=True)
    )
    if region:
        query = query.ilike("region", f"%{region}%")
    res = query.limit(30).execute()
    return {"items": res.data or [], "database_connected": True}


@router.post("/alerts", status_code=status.HTTP_201_CREATED)
def create_weather_alert(
    payload: WeatherAlertCreate,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    res = sb.table("weather_alerts").insert(payload.model_dump()).execute()
    created = (res.data or [None])[0]
    create_notification(
        notif_type="weather_warning",
        title=f"Weather Alert ({payload.severity.upper()}): {payload.title}",
        message=f"{payload.region} — Source: {payload.source}",
        target_role="citizen",
        metadata={"alert_id": created["id"] if created else None},
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="weather_alert_created",
        entity_type="weather_alerts",
        entity_id=created["id"] if created else None,
        ip_address=get_client_ip(request),
    )
    return {"item": created}


@router.get("/current")
async def get_current_weather(
    region: Optional[str] = Query(default=None),
    latitude: Optional[float] = Query(default=None),
    longitude: Optional[float] = Query(default=None),
):
    return await fetch_weather(latitude=latitude, longitude=longitude, region=region)
