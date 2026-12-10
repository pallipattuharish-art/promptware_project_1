# AI Multi-Agent System — Emergency Management

## The Seven Specialized Agents (`backend/app/agents/`)
1. **Weather Monitoring Agent** (`weather_agent.py`): Queries the modular weather service (`weather_service.py`) and summarizes weather risks. Reports `data_available: false` if `WEATHER_API_KEY` is missing.
2. **Emergency Assessment Agent** (`assessment_agent.py`): Evaluates incident severity, affected population, and immediate needs using transparent rules.
3. **Resource Allocation Agent** (`resource_agent.py`): Compares demand against actual `resources` rows and detects shortages without over-allocating.
4. **Route Optimization Agent** (`route_agent.py`): Evaluates Google Maps Routes API options (`maps_service.py`) and includes an explicit safety disclaimer.
5. **Supplier Coordination Agent** (`supplier_agent.py`): Matches shortages to registered suppliers and drafts proposed orders for human approval.
6. **Logistics Monitoring Agent** (`logistics_agent.py`): Evaluates fleet availability and active/delayed deliveries without fabricating GPS data.
7. **Emergency Coordination Agent** (`coordination_agent.py`): Combines all 6 specialist outputs into a consolidated response plan (`orchestrator.py`).

## Guardrails
- Structured JSON responses (`response_mime_type="application/json"`).
- Async timeouts (`20s`) and exponential retry handling.
- Every run is logged to `ai_agent_runs`.
- Human-in-the-loop approval is mandatory via `ai_recommendations`.
