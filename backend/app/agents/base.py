"""Base utilities for modular Gemini AI agents with structured JSON, timeouts, retries, and DB logging."""

import asyncio
import json
import time
from typing import Any, Awaitable, Callable, Dict, Optional
from google import genai
from google.genai import types
from app.core.config import get_settings
from app.core.supabase_client import get_supabase_admin


async def call_gemini_json(
    system_instruction: str,
    user_prompt: str,
    timeout_seconds: float = 20.0,
    max_retries: int = 2,
) -> Dict[str, Any]:
    """
    Call Google Gemini API expecting a structured JSON object.
    Never fabricates a successful response if GEMINI_API_KEY is missing or the call fails.
    """
    settings = get_settings()
    if not settings.gemini_configured:
        return {
            "success": False,
            "configured": False,
            "error": "GEMINI_API_KEY is not configured. Awaiting Gemini API credentials.",
        }

    client = genai.Client(api_key=settings.GEMINI_API_KEY)
    last_error = "Unknown error"

    for attempt in range(max_retries + 1):
        try:
            def _invoke():
                return client.models.generate_content(
                    model=settings.GEMINI_MODEL,
                    contents=user_prompt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_instruction,
                        response_mime_type="application/json",
                        temperature=0.2,
                    ),
                )

            response = await asyncio.wait_for(asyncio.to_thread(_invoke), timeout=timeout_seconds)
            raw_text = (response.text or "").strip()
            parsed = json.loads(raw_text)
            return {
                "success": True,
                "configured": True,
                "model": settings.GEMINI_MODEL,
                "data": parsed,
            }
        except asyncio.TimeoutError:
            last_error = f"Gemini API timed out after {timeout_seconds}s (attempt {attempt + 1})."
        except json.JSONDecodeError as exc:
            last_error = f"Gemini returned invalid JSON: {exc}"
        except Exception as exc:
            last_error = f"Gemini API error: {exc}"

        if attempt < max_retries:
            await asyncio.sleep(0.75 * (attempt + 1))

    return {
        "success": False,
        "configured": True,
        "error": last_error,
    }


async def run_logged_agent(
    agent_name: str,
    emergency_id: Optional[str],
    triggered_by: Optional[str],
    input_payload: Dict[str, Any],
    coro_fn: Callable[[], Awaitable[Dict[str, Any]]],
) -> Dict[str, Any]:
    """Execute an agent coroutine and log its run status, timing, and errors to ai_agent_runs."""
    sb = get_supabase_admin()
    run_id: Optional[str] = None
    start = time.perf_counter()

    if sb is not None:
        try:
            ins = (
                sb.table("ai_agent_runs")
                .insert(
                    {
                        "agent_name": agent_name,
                        "emergency_id": emergency_id,
                        "triggered_by": triggered_by,
                        "status": "running",
                        "input_payload": input_payload,
                    }
                )
                .execute()
            )
            if ins.data:
                run_id = ins.data[0]["id"]
        except Exception:
            pass

    result = await coro_fn()
    duration_ms = int((time.perf_counter() - start) * 1000)
    ok = bool(result.get("success"))
    status_str = "completed" if ok else ("timeout" if "timed out" in str(result.get("error", "")).lower() else "failed")

    if sb is not None and run_id is not None:
        try:
            sb.table("ai_agent_runs").update(
                {
                    "status": status_str,
                    "output_payload": result if ok else None,
                    "error_message": None if ok else result.get("error"),
                    "duration_ms": duration_ms,
                }
            ).eq("id", run_id).execute()
        except Exception:
            pass

    result["agent_name"] = agent_name
    result["run_id"] = run_id
    result["duration_ms"] = duration_ms
    return result
