"""Health check and public database-backed statistics endpoints."""

from fastapi import APIRouter
from app.core.config import get_settings
from app.core.supabase_client import get_supabase_admin

router = APIRouter(tags=["Health & Public"])


@router.get("/health")
def health_check():
    settings = get_settings()
    return {
        "status": "ok",
        "environment": settings.ENVIRONMENT,
        "integrations": {
            "supabase": settings.supabase_configured,
            "gemini": settings.gemini_configured,
            "google_maps": settings.maps_configured,
            "weather": settings.weather_configured,
        },
    }


@router.get("/public/stats")
def public_stats():
    """Return real database-backed counts for the landing page (never fabricated)."""
    sb = get_supabase_admin()
    if sb is None:
        return {
            "database_connected": False,
            "active_emergencies": 0,
            "available_resources_units": 0,
            "registered_suppliers": 0,
            "completed_deliveries": 0,
        }

    emergencies = sb.table("emergencies").select("id", count="exact").eq("status", "active").execute()
    resources = sb.table("resources").select("quantity, reserved_quantity").execute()
    suppliers = sb.table("suppliers").select("id", count="exact").eq("is_verified", True).execute()
    deliveries = sb.table("deliveries").select("id", count="exact").eq("status", "delivered").execute()

    total_available = sum(
        max(0, (r.get("quantity") or 0) - (r.get("reserved_quantity") or 0))
        for r in (resources.data or [])
    )

    return {
        "database_connected": True,
        "active_emergencies": emergencies.count or 0,
        "available_resources_units": total_available,
        "registered_suppliers": suppliers.count or 0,
        "completed_deliveries": deliveries.count or 0,
    }
