"""Multi-Agent Collaboration Orchestrator (Workflow Steps 1-10)."""

from typing import Any, Dict, Optional
from app.agents.assessment_agent import run_assessment_agent
from app.agents.base import run_logged_agent
from app.agents.coordination_agent import run_coordination_agent
from app.agents.logistics_agent import run_logistics_agent
from app.agents.resource_agent import run_resource_agent
from app.agents.route_agent import run_route_agent
from app.agents.supplier_agent import run_supplier_agent
from app.agents.weather_agent import run_weather_agent
from app.core.supabase_client import require_supabase


async def execute_response_plan_workflow(
    emergency_id: str,
    triggered_by: str,
) -> Dict[str, Any]:
    """
    Run the 7-agent collaboration workflow:
    1. Load real emergency, inventory, suppliers, vehicles, deliveries from Supabase.
    2. Assessment Agent -> 3. Weather Agent -> 4. Resource Agent ->
    5. Supplier Agent -> 6. Route Agent -> 7. Logistics Agent ->
    8. Coordination Agent combines outputs ->
    9. Persist pending recommendation requiring human coordinator approval.
    """
    sb = require_supabase()
    em_res = sb.table("emergencies").select("*").eq("id", emergency_id).limit(1).execute()
    if not em_res.data:
        return {"success": False, "error": "Emergency record not found."}
    emergency = em_res.data[0]

    resources = sb.table("resources").select("*").execute().data or []
    suppliers = sb.table("suppliers").select("*").eq("is_available", True).execute().data or []
    vehicles = sb.table("vehicles").select("*").execute().data or []
    deliveries = sb.table("deliveries").select("*").limit(25).execute().data or []

    assessment = await run_logged_agent(
        "Emergency Assessment Agent",
        emergency_id,
        triggered_by,
        {"emergency_id": emergency_id},
        lambda: run_assessment_agent(emergency),
    )

    weather = await run_logged_agent(
        "Weather Monitoring Agent",
        emergency_id,
        triggered_by,
        {"region": emergency.get("region")},
        lambda: run_weather_agent(
            region=emergency.get("region"),
            latitude=emergency.get("latitude"),
            longitude=emergency.get("longitude"),
        ),
    )

    resource_alloc = await run_logged_agent(
        "Resource Allocation Agent",
        emergency_id,
        triggered_by,
        {"emergency_id": emergency_id, "inventory_count": len(resources)},
        lambda: run_resource_agent(emergency, resources),
    )

    shortages = (resource_alloc.get("data") or {}).get("shortages", [])
    supplier_coord = await run_logged_agent(
        "Supplier Coordination Agent",
        emergency_id,
        triggered_by,
        {"shortages_count": len(shortages), "suppliers_count": len(suppliers)},
        lambda: run_supplier_agent(shortages, suppliers),
    )

    # Route Agent uses emergency coordinates and first depot resource coordinates if available
    depot = next((r for r in resources if r.get("latitude") and r.get("longitude")), None)
    if depot and emergency.get("latitude") and emergency.get("longitude"):
        route_eval = await run_logged_agent(
            "Route Optimization Agent",
            emergency_id,
            triggered_by,
            {"origin": depot.get("location"), "dest": emergency.get("region")},
            lambda: run_route_agent(
                origin_lat=depot["latitude"],
                origin_lng=depot["longitude"],
                dest_lat=emergency["latitude"],
                dest_lng=emergency["longitude"],
            ),
        )
    else:
        route_eval = {
            "success": True,
            "agent_name": "Route Optimization Agent",
            "data": {
                "recommended_route_index": None,
                "reasoning": "Origin depot or emergency coordinates are missing; route calculation skipped.",
            },
        }

    logistics_eval = await run_logged_agent(
        "Logistics Monitoring Agent",
        emergency_id,
        triggered_by,
        {"vehicles_count": len(vehicles), "deliveries_count": len(deliveries)},
        lambda: run_logistics_agent(vehicles, deliveries),
    )

    combined = {
        "emergency": emergency,
        "assessment": assessment,
        "weather": weather,
        "resource_allocation": resource_alloc,
        "supplier_coordination": supplier_coord,
        "route_optimization": route_eval,
        "logistics_monitoring": logistics_eval,
    }

    coordination = await run_logged_agent(
        "Emergency Coordination Agent",
        emergency_id,
        triggered_by,
        {"emergency_id": emergency_id},
        lambda: run_coordination_agent(combined),
    )

    # Persist recommendation for human-in-the-loop review
    rec_row: Optional[Dict[str, Any]] = None
    try:
        summary = (coordination.get("data") or {}).get(
            "executive_summary",
            coordination.get("error", "AI Coordination run finished."),
        )
        ins = (
            sb.table("ai_recommendations")
            .insert(
                {
                    "run_id": coordination.get("run_id"),
                    "emergency_id": emergency_id,
                    "recommendation_type": "consolidated_response_plan",
                    "summary": summary,
                    "details": combined | {"coordination": coordination},
                    "requires_human_approval": True,
                    "approval_status": "pending",
                }
            )
            .execute()
        )
        if ins.data:
            rec_row = ins.data[0]
    except Exception:
        pass

    return {
        "success": coordination.get("success", False),
        "emergency_id": emergency_id,
        "requires_human_approval": True,
        "recommendation": rec_row,
        "agents": {
            "assessment": assessment,
            "weather": weather,
            "resource_allocation": resource_alloc,
            "supplier_coordination": supplier_coord,
            "route_optimization": route_eval,
            "logistics_monitoring": logistics_eval,
            "coordination": coordination,
        },
    }
