"""Agent 7: Emergency Coordination Agent."""

import json
from typing import Any, Dict
from app.agents.base import call_gemini_json

SYSTEM_PROMPT = (
    "You are the Emergency Coordination Agent. Synthesize the outputs of the 6 specialist agents "
    "(Assessment, Weather, Resource, Supplier, Route, Logistics) into a consolidated response plan for human coordinators. "
    "Clearly flag any unavailable data or bottlenecks. Never claim actions were executed automatically. "
    "Return JSON with keys: "
    "executive_summary (string), priority_actions (list of strings), "
    "supply_allocation_plan (list of strings), bottlenecks (list of strings), "
    "unavailable_data_notes (list of strings), requires_human_approval (boolean, always true)."
)


async def run_coordination_agent(agent_outputs: Dict[str, Any]) -> Dict[str, Any]:
    prompt = f"Synthesize these specialist agent outputs:\n{json.dumps(agent_outputs, default=str, indent=2)}"
    return await call_gemini_json(SYSTEM_PROMPT, prompt)
