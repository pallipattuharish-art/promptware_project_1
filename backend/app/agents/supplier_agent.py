"""Agent 5: Supplier Coordination Agent."""

import json
from typing import Any, Dict, List
from app.agents.base import call_gemini_json

SYSTEM_PROMPT = (
    "You are the Supplier Coordination Agent. Match emergency shortages against ONLY the registered suppliers "
    "and actual inventory provided. Do NOT place real orders; generate proposed draft orders for human approval. "
    "Return JSON with keys: "
    "recommended_suppliers (list of {supplier_id, business_name, region, rationale}), "
    "proposed_orders (list of {supplier_id, item_name, quantity, rationale}), "
    "summary (string), requires_human_approval (boolean, always true)."
)


async def run_supplier_agent(
    shortages: List[Dict[str, Any]],
    suppliers: List[Dict[str, Any]],
) -> Dict[str, Any]:
    prompt = (
        f"Identified Shortages:\n{json.dumps(shortages, default=str, indent=2)}\n\n"
        f"Registered Suppliers:\n{json.dumps(suppliers, default=str, indent=2)}"
    )
    return await call_gemini_json(SYSTEM_PROMPT, prompt)
