"""Database-backed notifications endpoints."""

from fastapi import APIRouter, Depends, HTTPException
from app.core.security import AuthenticatedUser, get_current_user
from app.core.supabase_client import require_supabase

router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("")
def list_notifications(user: AuthenticatedUser = Depends(get_current_user)):
    sb = require_supabase()
    res = (
        sb.table("notifications")
        .select("*")
        .or_(f"recipient_id.eq.{user.id},target_role.eq.{user.role}")
        .order("created_at", desc=True)
        .limit(50)
        .execute()
    )
    return {"items": res.data or []}


@router.patch("/{notification_id}/read")
def mark_read(notification_id: str, user: AuthenticatedUser = Depends(get_current_user)):
    sb = require_supabase()
    res = (
        sb.table("notifications")
        .update({"is_read": True})
        .eq("id", notification_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Notification not found.")
    return {"item": res.data[0]}
