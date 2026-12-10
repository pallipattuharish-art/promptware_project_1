"""Authentication and profile endpoints."""

from fastapi import APIRouter, Depends, Request
from app.core.security import AuthenticatedUser, get_client_ip, get_current_user
from app.core.supabase_client import require_supabase
from app.schemas.common import ProfileUpdate
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/me")
def get_me(user: AuthenticatedUser = Depends(get_current_user)):
    sb = require_supabase()
    res = sb.table("profiles").select("*").eq("id", user.id).limit(1).execute()
    return {"user": (res.data or [None])[0]}


@router.put("/me")
def update_me(
    payload: ProfileUpdate,
    request: Request,
    user: AuthenticatedUser = Depends(get_current_user),
):
    sb = require_supabase()
    updates = payload.model_dump(exclude_none=True)
    if not updates:
        return {"updated": False, "message": "No profile fields provided."}

    res = sb.table("profiles").update(updates).eq("id", user.id).execute()
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="profile_updated",
        entity_type="profiles",
        entity_id=user.id,
        details={"fields": list(updates.keys())},
        ip_address=get_client_ip(request),
    )
    return {"updated": True, "user": (res.data or [None])[0]}
