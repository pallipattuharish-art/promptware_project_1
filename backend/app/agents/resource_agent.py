"""Agent 3: Resource Allocation Agent."""

import json
from typing import Any, Dict, List
from app.agents.base import call_gemini_json

SYSTEM_PROMPT = (
    "You are the Resource Allocation Agent. Compare emergency demand against the ACTUAL inventory rows provided. "
    "Never over-allocate beyond (quantity - reserved_quantity) and never invent inventory. "
    "Return JSON with keys: "
    "recommended_allocations (list of {resource_id, name, category, allocate_qty, reason}), "
    "shortages (list of {category, shortfall_qty, severity}), "
    "summary (string)."
)


async def run_resource_agent(
    emergency_context: Dict[str, Any],
    inventory_rows: List[Dict[str, Any]],
) -> Dict[str, Any]:
    compact_inv = [
        {
            "id": r.get("id"),
            "name": r.get("name"),
            "category": r.get("category"),
            "available_qty": max(0, (r.get("quantity", 0) - r.get("reserved_quantity", 0))),
            "location": r.get("location"),
        }
        for r in inventory_rows
    ]
    prompt = (
        f"Emergency:\n{json.dumps(emergency_context, default=str, indent=2)}\n\n"
        f"Actual Available Inventory:\n{json.dumps(compact_inv, default=str, indent=2)}"
    )
    return await call_gemini_json(SYSTEM_PROMPT, prompt)
