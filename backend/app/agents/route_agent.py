"""Agent 4: Route Optimization Agent."""

import json
from typing import Any, Dict, List
from app.agents.base import call_gemini_json
from app.services.maps_service import ROUTE_SAFETY_DISCLAIMER, compute_routes

SYSTEM_PROMPT = (
    "You are the Route Optimization Agent. Evaluate ONLY the route options returned by Google Maps Routes API "
    "and any verified hazard notes provided. Never invent road conditions or claim a route is guaranteed safe. "
    "Return JSON with keys: "
    "recommended_route_index (integer or null), alternative_route_index (integer or null), "
    "reasoning (string), hazard_warnings (list of strings), disclaimer (string)."
)


async def run_route_agent(
    origin_lat: float,
    origin_lng: float,
    dest_lat: float,
    dest_lng: float,
    known_hazards: List[str] | None = None,
) -> Dict[str, Any]:
    routes_resp = await compute_routes(origin_lat, origin_lng, dest_lat, dest_lng)
    if not routes_resp.get("available"):
        return {
            "success": True,
            "configured": routes_resp.get("configured", False),
            "routes_data": routes_resp,
            "data": {
                "recommended_route_index": None,
                "alternative_route_index": None,
                "reasoning": routes_resp.get("reason", "Route data unavailable."),
                "hazard_warnings": known_hazards or [],
                "disclaimer": ROUTE_SAFETY_DISCLAIMER,
            },
        }

    prompt = (
        f"Routes from Google Maps API:\n{json.dumps(routes_resp['routes'], indent=2)}\n\n"
        f"Verified Hazards:\n{json.dumps(known_hazards or [], indent=2)}"
    )
    ai_resp = await call_gemini_json(SYSTEM_PROMPT, prompt)
    ai_resp["routes_data"] = routes_resp
    return ai_resp
