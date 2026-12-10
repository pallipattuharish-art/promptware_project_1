"""Google Maps Routes & Geocoding service."""

from typing import Any, Dict, List
import httpx
from app.core.config import get_settings

ROUTE_SAFETY_DISCLAIMER = (
    "Route metrics are provided for decision support only. Google Maps routing "
    "does not guarantee road safety or passability during active disasters; "
    "verify local authority advisories before dispatch."
)


async def compute_routes(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    avoid_tolls: bool = False,
) -> Dict[str, Any]:
    """Call Google Maps Routes API v2 for primary and alternative routes."""
    settings = get_settings()
    if not settings.maps_configured:
        return {
            "available": False,
            "configured": False,
            "routes": [],
            "disclaimer": ROUTE_SAFETY_DISCLAIMER,
            "reason": "GOOGLE_MAPS_API_KEY is not configured. Awaiting Google Maps credentials.",
        }

    url = "https://routes.googleapis.com/directions/v2:computeRoutes"
    headers = {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": settings.GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": (
            "routes.duration,routes.distanceMeters,routes.description,"
            "routes.polyline.encodedPolyline,routes.routeLabels"
        ),
    }
    payload: Dict[str, Any] = {
        "origin": {"location": {"latLng": {"latitude": origin_lat, "longitude": origin_lng}}},
        "destination": {"location": {"latLng": {"latitude": dest_lat, "longitude": dest_lng}}},
        "travelMode": "DRIVE",
        "routingPreference": "TRAFFIC_AWARE",
        "computeAlternativeRoutes": True,
        "routeModifiers": {"avoidTolls": avoid_tolls},
    }

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code != 200:
                return {
                    "available": False,
                    "configured": True,
                    "routes": [],
                    "disclaimer": ROUTE_SAFETY_DISCLAIMER,
                    "reason": f"Google Routes API returned HTTP {resp.status_code}.",
                }
            data = resp.json()
            parsed_routes: List[Dict[str, Any]] = []
            for idx, r in enumerate(data.get("routes", [])):
                dur_str = r.get("duration", "0s")
                dur_sec = int(dur_str.rstrip("s")) if dur_str.endswith("s") else 0
                parsed_routes.append(
                    {
                        "index": idx,
                        "summary": r.get("description") or f"Route {idx + 1}",
                        "labels": r.get("routeLabels", []),
                        "distance_km": round((r.get("distanceMeters", 0) or 0) / 1000.0, 2),
                        "duration_minutes": round(dur_sec / 60.0, 1),
                        "encoded_polyline": (r.get("polyline") or {}).get("encodedPolyline"),
                    }
                )
            return {
                "available": True,
                "configured": True,
                "routes": parsed_routes,
                "disclaimer": ROUTE_SAFETY_DISCLAIMER,
            }
    except httpx.TimeoutException:
        return {
            "available": False,
            "configured": True,
            "routes": [],
            "disclaimer": ROUTE_SAFETY_DISCLAIMER,
            "reason": "Google Routes API request timed out.",
        }
    except Exception as exc:
        return {
            "available": False,
            "configured": True,
            "routes": [],
            "disclaimer": ROUTE_SAFETY_DISCLAIMER,
            "reason": f"Google Routes API error: {exc}",
        }
