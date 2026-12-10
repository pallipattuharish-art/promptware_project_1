"""AI Multi-Agent REST endpoints with human-in-the-loop approval."""

import json
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Request
from app.agents.assessment_agent import run_assessment_agent
from app.agents.base import call_gemini_json, run_logged_agent
from app.agents.orchestrator import execute_response_plan_workflow
from app.agents.resource_agent import run_resource_agent
from app.agents.route_agent import run_route_agent
from app.core.security import AuthenticatedUser, get_client_ip, require_roles
from app.core.supabase_client import require_supabase
from app.schemas.common import (
    AIAllocateRequest,
    AIAssessRequest,
    AIAssistantRequest,
    AIPlanRequest,
    AIRecommendationReview,
    AIRouteRequest,
)
from app.services.audit_service import record_audit_log

router = APIRouter(prefix="/ai", tags=["AI Multi-Agent System"])


@router.post("/assess-emergency")
async def assess_emergency(
    payload: AIAssessRequest,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    context = payload.model_dump(exclude_none=True)
    if payload.emergency_id:
        res = sb.table("emergencies").select("*").eq("id", payload.emergency_id).limit(1).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Emergency not found.")
        context = res.data[0]
    elif payload.request_id:
        res = sb.table("emergency_requests").select("*").eq("id", payload.request_id).limit(1).execute()
        if not res.data:
            raise HTTPException(status_code=404, detail="Emergency request not found.")
        context = res.data[0]

    return await run_logged_agent(
        "Emergency Assessment Agent",
        payload.emergency_id,
        user.id,
        context,
        lambda: run_assessment_agent(context),
    )


@router.post("/allocate-resources")
async def allocate_resources(
    payload: AIAllocateRequest,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    em = sb.table("emergencies").select("*").eq("id", payload.emergency_id).limit(1).execute()
    if not em.data:
        raise HTTPException(status_code=404, detail="Emergency not found.")
    resources = sb.table("resources").select("*").execute().data or []

    return await run_logged_agent(
        "Resource Allocation Agent",
        payload.emergency_id,
        user.id,
        payload.model_dump(),
        lambda: run_resource_agent(em.data[0], resources),
    )


@router.post("/optimize-route")
async def optimize_route(
    payload: AIRouteRequest,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    return await run_logged_agent(
        "Route Optimization Agent",
        payload.emergency_id,
        user.id,
        payload.model_dump(),
        lambda: run_route_agent(
            origin_lat=payload.origin_lat,
            origin_lng=payload.origin_lng,
            dest_lat=payload.dest_lat,
            dest_lng=payload.dest_lng,
            known_hazards=payload.known_hazards,
        ),
    )


@router.post("/generate-response-plan")
async def generate_response_plan(
    payload: AIPlanRequest,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    result = await execute_response_plan_workflow(payload.emergency_id, user.id)
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action="ai_response_plan_generated",
        entity_type="emergencies",
        entity_id=payload.emergency_id,
        details={"success": result.get("success")},
        ip_address=get_client_ip(request),
    )
    return result


@router.post("/assistant")
async def command_center_assistant(
    payload: AIAssistantRequest,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    """Natural Language Command Center Assistant grounded strictly in live Supabase records."""
    sb = require_supabase()
    emergencies = sb.table("emergencies").select("id, title, category, severity, status, region, affected_people, is_simulated").eq("status", "active").limit(15).execute().data or []
    resources = sb.table("resources").select("id, name, category, quantity, reserved_quantity, location").limit(30).execute().data or []
    suppliers = sb.table("suppliers").select("id, business_name, region, categories, is_available").eq("is_available", True).limit(20).execute().data or []
    vehicles = sb.table("vehicles").select("id, registration_number, vehicle_type, status, current_location").limit(20).execute().data or []

    system_prompt = (
        "You are the Emergency Management Command Center AI Assistant. "
        "Answer ONLY using the provided database records. Never invent emergencies, stock, suppliers, or routes. "
        "If data is unavailable, state it clearly. Always remind the coordinator that human approval is required for orders or dispatches. "
        "Return JSON with keys: answer (string), referenced_emergencies (list), proposed_next_steps (list of strings), requires_human_approval (boolean)."
    )
    user_prompt = (
        f"Coordinator Query: {payload.query}\n\n"
        f"Active Emergencies: {json.dumps(emergencies, default=str)}\n"
        f"Inventory: {json.dumps(resources, default=str)}\n"
        f"Available Suppliers: {json.dumps(suppliers, default=str)}\n"
        f"Vehicles: {json.dumps(vehicles, default=str)}"
    )
    return await run_logged_agent(
        "Command Center Assistant",
        None,
        user.id,
        {"query": payload.query},
        lambda: call_gemini_json(system_prompt, user_prompt),
    )


@router.get("/recommendations")
def list_recommendations(
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    res = sb.table("ai_recommendations").select("*").order("created_at", desc=True).limit(30).execute()
    return {"items": res.data or []}


@router.post("/recommendations/{rec_id}/review")
def review_recommendation(
    rec_id: str,
    payload: AIRecommendationReview,
    request: Request,
    user: AuthenticatedUser = Depends(
        require_roles("emergency_responder", "logistics_coordinator", "admin")
    ),
):
    sb = require_supabase()
    res = (
        sb.table("ai_recommendations")
        .update(
            {
                "approval_status": payload.approval_status,
                "reviewed_by": user.id,
                "reviewed_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        .eq("id", rec_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Recommendation not found.")
    record_audit_log(
        actor_id=user.id,
        actor_role=user.role,
        action=f"ai_recommendation_{payload.approval_status}",
        entity_type="ai_recommendations",
        entity_id=rec_id,
        ip_address=get_client_ip(request),
    )
    return {"item": res.data[0]}
