"""Backend API, RBAC, and AI Agent unit & integration tests."""

import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.security import AuthenticatedUser, get_current_user
from app.agents.base import call_gemini_json
from app.services.weather_service import fetch_weather
from app.services.maps_service import compute_routes

client = TestClient(app)


def test_health_endpoint():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert "integrations" in body


def test_public_stats_without_db():
    resp = client.get("/api/public/stats")
    assert resp.status_code == 200
    body = resp.json()
    assert "active_emergencies" in body
    assert "database_connected" in body


def test_protected_endpoint_requires_auth():
    resp = client.get("/api/auth/me")
    assert resp.status_code == 401


def test_admin_endpoint_blocks_citizen():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id="user-1", email="citizen@example.com", role="citizen"
    )
    try:
        resp = client.get("/api/admin/users")
        assert resp.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_sos_validation_rejects_short_description():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id="user-1", email="citizen@example.com", role="citizen"
    )
    try:
        resp = client.post(
            "/api/emergencies/requests",
            json={
                "category": "Flood",
                "affected_people": 3,
                "description": "help",
                "location_consent": False,
            },
        )
        assert resp.status_code == 422
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_gemini_reports_unconfigured_honestly():
    res = await call_gemini_json("sys", "user")
    assert res["success"] is False
    assert res["configured"] is False


@pytest.mark.asyncio
async def test_weather_reports_unconfigured_honestly():
    res = await fetch_weather(region="Chennai")
    assert res["available"] is False
    assert res["configured"] is False


@pytest.mark.asyncio
async def test_maps_reports_unconfigured_honestly():
    res = await compute_routes(13.08, 80.27, 13.06, 80.25)
    assert res["available"] is False
    assert res["configured"] is False
    assert "disclaimer" in res
