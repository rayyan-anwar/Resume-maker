import hashlib
import json
import sqlite3
import time
import secrets
from urllib.parse import parse_qs, urlparse

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from backend.app import main as api


@pytest.fixture
def google_ai_client(monkeypatch, tmp_path):
    monkeypatch.setenv("GOOGLE_AI_CLIENT_ID", "google-client")
    monkeypatch.setenv("GOOGLE_AI_CLIENT_SECRET", "google-secret")
    monkeypatch.setenv("GOOGLE_AI_REDIRECT_URI", "https://api.example.test/api/v1/ai/google/callback")
    monkeypatch.setenv("GOOGLE_AI_FRONTEND_URL", "https://forma.example.test/")
    monkeypatch.setenv("FORMA_AI_TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode())
    monkeypatch.setenv("CANVA_SESSION_SECRET", "test-session-signing-secret")
    monkeypatch.setattr(api, "DB_PATH", tmp_path / "ai.sqlite3")
    return TestClient(api.app, base_url="https://testserver", follow_redirects=False)


def test_google_ai_status_requires_complete_backend_configuration(monkeypatch):
    for key in ("GOOGLE_AI_CLIENT_ID", "GOOGLE_AI_CLIENT_SECRET", "GOOGLE_AI_REDIRECT_URI", "FORMA_AI_TOKEN_ENCRYPTION_KEY", "CANVA_SESSION_SECRET"):
        monkeypatch.delenv(key, raising=False)
    response = TestClient(api.app).get("/api/v1/ai/google/status")
    assert response.status_code == 200
    assert response.json()["configured"] is False


def test_google_ai_authorize_uses_cloud_platform_scope_and_stores_state(google_ai_client):
    response = google_ai_client.get("/api/v1/ai/google/authorize")
    assert response.status_code == 302
    query = parse_qs(urlparse(response.headers["location"]).query)
    assert response.headers["location"].startswith("https://accounts.google.com/")
    assert query["scope"] == ["https://www.googleapis.com/auth/cloud-platform"]
    assert query["client_id"] == ["google-client"]
    state = query["state"][0]
    with sqlite3.connect(api.DB_PATH) as conn:
        assert conn.execute("SELECT sid FROM ai_google_pending WHERE state=?", (state,)).fetchone()


def test_google_ai_callback_rejects_unknown_state(google_ai_client):
    google_ai_client.get("/api/v1/ai/google/authorize")
    response = google_ai_client.get("/api/v1/ai/google/callback?code=fake&state=unknown")
    assert response.status_code == 400


def test_google_ai_exchange_is_single_use_and_access_token_is_encrypted(google_ai_client):
    sid = "google-ai-session"
    code = secrets.token_urlsafe(36)
    payload = {"access_token": "private-google-access", "refresh_token": "private-refresh", "expires_at": time.time() + 3600}
    encrypted = api._google_ai_fernet().encrypt(json.dumps(payload).encode())
    with api._db() as conn:
        conn.execute("INSERT INTO ai_google_tokens(sid,token,updated) VALUES(?,?,?)", (sid, encrypted, int(time.time())))
        conn.execute("INSERT INTO ai_google_exchange(code_hash,sid,expires) VALUES(?,?,?)", (hashlib.sha256(code.encode()).hexdigest(), sid, int(time.time()) + 60))
    exchanged = google_ai_client.post("/api/v1/ai/google/exchange", json={"code": code})
    assert exchanged.status_code == 200
    token = exchanged.json()["session_token"]
    access = google_ai_client.get("/api/v1/ai/google/token", headers={"Authorization": "Bearer " + token})
    assert access.status_code == 200
    assert access.json()["access_token"] == "private-google-access"
    assert access.headers["cache-control"] == "no-store"
    with sqlite3.connect(api.DB_PATH) as conn:
        stored = conn.execute("SELECT token FROM ai_google_tokens WHERE sid=?", (sid,)).fetchone()[0]
    assert b"private-google-access" not in stored
    assert google_ai_client.post("/api/v1/ai/google/exchange", json={"code": code}).status_code == 400


def test_google_ai_token_endpoint_rejects_missing_session(google_ai_client):
    assert google_ai_client.get("/api/v1/ai/google/token").status_code == 401
