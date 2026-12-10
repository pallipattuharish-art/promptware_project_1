"""Agent 1: Weather Monitoring Agent."""

import json
from typing import Any, Dict, Optional
from app.agents.base import call_gemini_json
from app.services.weather_service import fetch_weather

SYSTEM_PROMPT = (
    "You are the Weather Monitoring Agent for an Emergency Management platform. "
    "Analyze ONLY the provided real weather telemetry and emergency context. "
    "Never invent weather measurements. Return JSON with keys: "
    "risk_level (low|medium|high|critical), affected_regions (list of strings), "
    "summary (string), operational_warnings (list of strings), data_available (boolean)."
)


async def run_weather_agent(
    region: Optional[str] = None,
    latitude: Optional[float] = None,
    longitude: Optional[float] = None,
) -> Dict[str, Any]:
    weather_data = await fetch_weather(latitude=latitude, longitude=longitude, region=region)
    if not weather_data.get("available"):
        return {
            "success": True,
            "configured": weather_data.get("configured", False),
            "weather_telemetry": weather_data,
            "data": {
                "risk_level": "unknown",
                "affected_regions": [region] if region else [],
                "summary": weather_data.get("reason", "Weather telemetry unavailable."),
                "operational_warnings": ["Live weather telemetry unavailable; verify local meteorological advisories."],
                "data_available": False,
            },
        }

    prompt = f"Analyze this verified weather telemetry:\n{json.dumps(weather_data, indent=2)}"
    ai_resp = await call_gemini_json(SYSTEM_PROMPT, prompt)
    ai_resp["weather_telemetry"] = weather_data
    return ai_resp
