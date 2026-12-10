"""Audit logging and database-backed notification helpers."""

from typing import Any, Dict, Optional
from app.core.supabase_client import get_supabase_admin


def record_audit_log(
    actor_id: Optional[str],
    actor_role: Optional[str],
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    details: Optional[Dict[str, Any]] = None,
    ip_address: Optional[str] = None,
) -> None:
    """Persist an immutable audit log entry when Supabase is configured."""
    sb = get_supabase_admin()
    if sb is None:
        return
    try:
        sb.table("audit_logs").insert(
            {
                "actor_id": actor_id,
                "actor_role": actor_role,
                "action": action,
                "entity_type": entity_type,
                "entity_id": entity_id,
                "details": details or {},
                "ip_address": ip_address,
            }
        ).execute()
    except Exception:
        # Audit logging should never crash the primary business transaction
        pass


def create_notification(
    notif_type: str,
    title: str,
    message: str,
    recipient_id: Optional[str] = None,
    target_role: Optional[str] = None,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """Insert a database-backed notification for Realtime delivery."""
    sb = get_supabase_admin()
    if sb is None:
        return
    try:
        sb.table("notifications").insert(
            {
                "recipient_id": recipient_id,
                "target_role": target_role,
                "type": notif_type,
                "title": title,
                "message": message,
                "metadata": metadata or {},
            }
        ).execute()
    except Exception:
        pass
