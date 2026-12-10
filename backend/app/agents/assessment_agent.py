"""Agent 2: Emergency Assessment Agent."""

import json
from typing import Any, Dict
from app.agents.base import call_gemini_json

SYSTEM_PROMPT = (
    "You are the Emergency Assessment Agent. Evaluate the incoming emergency record or SOS request "
    "using transparent severity rules (life-safety threat, affected people count, infrastructure impact). "
    "Never fabricate facts. Return JSON with keys: "
    "category (string), urgency (low|medium|high|critical), priority_score (1-100 integer), "
    "priority_explanation (string), immediate_needs (list of strings), incident_summary (string)."
)


async def run_assessment_agent(emergency_context: Dict[str, Any]) -> Dict[str, Any]:
    prompt = f"Assess this emergency context:\n{json.dumps(emergency_context, default=str, indent=2)}"
    return await call_gemini_json(SYSTEM_PROMPT, prompt)
