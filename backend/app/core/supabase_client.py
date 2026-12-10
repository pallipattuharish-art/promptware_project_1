"""Supabase client initialization for backend service-role operations."""

from functools import lru_cache
from typing import Optional
from supabase import Client, create_client
from app.core.config import get_settings


@lru_cache
def get_supabase_admin() -> Optional[Client]:
    """Return a service-role Supabase client if configured, otherwise None."""
    settings = get_settings()
    if not settings.supabase_configured:
        return None
    return create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)


def require_supabase() -> Client:
    """Return configured Supabase client or raise a clear 503 error."""
    from fastapi import HTTPException, status

    client = get_supabase_admin()
    if client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Supabase database is not configured. Set SUPABASE_URL and "
                "SUPABASE_SERVICE_ROLE_KEY in backend/.env."
            ),
        )
    return client
