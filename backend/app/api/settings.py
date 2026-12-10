"""User settings endpoints persisted in Supabase user_settings table."""

from typing import Literal, Optional
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user
from app.core.supabase_client import require_supabase
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/settings", tags=["User Settings"])


class UserSettingsUpdate(BaseModel):
    preferred_language: Optional[Literal["en", "te"]] = None
    font_size: Optional[Literal["normal", "large"]] = None
    high_contrast: Optional[bool] = None
    reduced_motion: Optional[bool] = None
    theme: Optional[Literal["light", "dark"]] = None
    notify_emergency_alerts: Optional[bool] = None
    notify_weather_alerts: Optional[bool] = None
    notify_flood_alerts: Optional[bool] = None
    notify_earthquake_alerts: Optional[bool] = None
    notify_request_updates: Optional[bool] = None
    notify_delivery_updates: Optional[bool] = None
    location_sharing_consent: Optional[bool] = None
    profile_visibility: Optional[Literal["private", "responders_only"]] = None


DEFAULT_SETTINGS = {
    "preferred_language": "en",
    "font_size": "normal",
    "high_contrast": False,
    "reduced_motion": False,
    "theme": "light",
    "notify_emergency_alerts": True,
    "notify_weather_alerts": True,
    "notify_flood_alerts": True,
    "notify_earthquake_alerts": True,
    "notify_request_updates": True,
    "notify_delivery_updates": True,
    "location_sharing_consent": False,
    "profile_visibility": "responders_only",
    "deletion_requested": False,
}


@router.get("")
def get_user_settings(user: AuthenticatedUser = Depends(get_current_user)):
    sb = require_supabase()
    res = sb.table("user_settings").select("*").eq("user_id", user.id).limit(1).execute()
    if res.data:
        return {"settings": res.data[0]}
    return {"settings": {"user_id": user.id, **DEFAULT_SETTINGS}}


@router.put("")
def update_user_settings(
    payload: UserSettingsUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    updates = payload.model_dump(exclude_none=True)
    record = {"user_id": user.id, **updates}
    res = sb.table("user_settings").upsert(record, on_conflict="user_id").execute()
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="settings_updated",
        entity_type="user_settings",
        entity_id=user.id,
        details=updates,
        ip_address=get_client_ip(request),
    )
    return {"settings": (res.data or [record])[0]}


@router.post("/request-deletion")
def request_account_deletion(
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    res = (
        sb.table("user_settings")
        .upsert({"user_id": user.id, "deletion_requested": True}, on_conflict="user_id")
        .execute()
    )
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="account_deletion_requested",
        entity_type="profiles",
        entity_id=user.id,
        ip_address=get_client_ip(request),
    )
    return {"requested": True, "settings": (res.data or [None])[0]}
