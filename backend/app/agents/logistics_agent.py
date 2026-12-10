"""Agent 6: Logistics Monitoring Agent."""

import json
from typing import Any, Dict, List
from app.agents.base import call_gemini_json

SYSTEM_PROMPT = (
    "You are the Logistics Monitoring Agent. Evaluate ONLY the provided vehicle fleet and active deliveries. "
    "Never fabricate GPS coordinates or vehicle movements. "
    "Return JSON with keys: "
    "available_vehicles (list of {vehicle_id, registration_number, vehicle_type, capacity_kg}), "
    "delayed_deliveries (list of {delivery_id, reason}), "
    "logistics_alerts (list of strings), summary (string)."
)


async def run_logistics_agent(
    vehicles: List[Dict[str, Any]],
    deliveries: List[Dict[str, Any]],
) -> Dict[str, Any]:
    prompt = (
        f"Fleet Vehicles:\n{json.dumps(vehicles, default=str, indent=2)}\n\n"
        f"Active/Recent Deliveries:\n{json.dumps(deliveries, default=str, indent=2)}"
    )
    return await call_gemini_json(SYSTEM_PROMPT, prompt)
