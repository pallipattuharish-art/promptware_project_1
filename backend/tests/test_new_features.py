"""Tests for bilingual safety assistant, weather alerts, settings, and responder RBAC."""

from fastapi.testclient import TestClient
from app.main import app
from app.core.security import AuthenticatedUser, get_current_user

client = TestClient(app)


def test_weather_alerts_public_endpoint():
    resp = client.get("/api/weather/alerts")
    assert resp.status_code == 200
    assert "items" in resp.json()


def test_safety_assistant_english_returns_preloaded_immediately():
    resp = client.post(
        "/api/ai/safety-assistant",
        json={"emergency_type": "Flood", "message": "Water rising near house", "language": "en"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["language"] == "en"
    assert len(body["immediate_actions"]) >= 4
    assert "112" in body["emergency_contact"]


def test_safety_assistant_telugu_returns_preloaded_immediately():
    resp = client.post(
        "/api/ai/safety-assistant",
        json={"emergency_type": "Earthquake", "message": "భూకంపం వస్తోంది", "language": "te"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["language"] == "te"
    assert len(body["immediate_actions"]) >= 4
    assert "112" in body["emergency_contact"]


def test_settings_requires_auth():
    resp = client.get("/api/settings")
    assert resp.status_code == 401


def test_responder_accept_blocks_citizen():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id="citizen-1", email="citizen@example.com", role="citizen"
    )
    try:
        resp = client.post("/api/emergencies/requests/req-123/accept")
        assert resp.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_responder_location_blocks_citizen():
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        id="citizen-1", email="citizen@example.com", role="citizen"
    )
    try:
        resp = client.post(
            "/api/logistics/responder-location",
            json={"latitude": 16.5, "longitude": 80.6},
        )
        assert resp.status_code == 403
    finally:
        app.dependency_overrides.clear()
