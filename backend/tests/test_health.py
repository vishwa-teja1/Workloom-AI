"""Automated tests for the Stage 1 health-check API."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint_returns_service_metadata() -> None:
    response = client.get("/")
    assert response.status_code == 200
    payload = response.json()
    assert payload["service"] == "Workloom AI"
    assert payload["health_endpoint"] == "/api/health"


def test_health_endpoint_returns_ok_schema() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "Workloom AI"
    assert "version" in payload
    assert "environment" in payload
    assert "stage" in payload
    assert "ai_mode" in payload
    assert "python_version" in payload
    assert "timestamp" in payload
    assert "message" in payload
