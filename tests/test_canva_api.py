import base64
import json
import sqlite3
from urllib.parse import parse_qs, urlparse

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

from backend.app import main as api


@pytest.fixture
def canva_env(monkeypatch, tmp_path):
    monkeypatch.setenv("CANVA_CLIENT_ID", "test-client")
    monkeypatch.setenv("CANVA_CLIENT_SECRET", "test-secret")
    monkeypatch.setenv("CANVA_REDIRECT_URI", "https://api.example.test/api/v1/canva/callback")
    monkeypatch.setenv("CANVA_SESSION_SECRET", "a-long-test-session-secret")
    monkeypatch.setenv("CANVA_TOKEN_ENCRYPTION_KEY", Fernet.generate_key().decode())
    monkeypatch.setenv("FORMA_CANVA_ADMIN_KEY", "test-owner-admin-key")
    monkeypatch.setenv("FORMA_FRONTEND_URL", "https://forma.example.test/")
    monkeypatch.setattr(api, "DB_PATH", tmp_path / "canva.sqlite3")
    return TestClient(api.app, base_url="https://testserver", follow_redirects=False)


def owner_login(client):
    response = client.post("/api/v1/admin/session", json={"key": "test-owner-admin-key"})
    assert response.status_code == 200
    assert response.json()["authenticated"] is True


def test_canva_status_reports_unconfigured_without_secrets(monkeypatch):
    for key in ("CANVA_CLIENT_ID", "CANVA_CLIENT_SECRET", "CANVA_REDIRECT_URI", "CANVA_SESSION_SECRET", "CANVA_TOKEN_ENCRYPTION_KEY"):
        monkeypatch.delenv(key, raising=False)
    client = TestClient(api.app)
    response = client.get("/api/v1/canva/status")
    assert response.status_code == 200
    assert response.json() == {"configured": False, "connected": False}



def test_canva_owner_routes_reject_public_visitors(canva_env):
    assert canva_env.get("/api/v1/canva/authorize").status_code == 401
    assert canva_env.get("/api/v1/canva/designs").status_code == 401
    bad_login = canva_env.post("/api/v1/admin/session", json={"key": "not-the-key"})
    assert bad_login.status_code == 401


def test_canva_authorize_uses_pkce_s256_and_persists_state(canva_env):
    owner_login(canva_env)
    response = canva_env.get("/api/v1/canva/authorize")
    assert response.status_code == 302
    location = response.headers["location"]
    query = parse_qs(urlparse(location).query)
    assert urlparse(location).netloc == "www.canva.com"
    assert query["code_challenge_method"] == ["S256"]
    assert query["response_type"] == ["code"]
    assert query["client_id"] == ["test-client"]
    assert query["scope"] == ["design:meta:read design:content:write"]
    assert canva_env.cookies.get("forma_canva_sid")
    assert canva_env.cookies.get("forma_canva_admin")
    state = query["state"][0]
    with sqlite3.connect(api.DB_PATH) as conn:
        row = conn.execute("SELECT state, verifier FROM canva_pending WHERE state=?", (state,)).fetchone()
    assert row and len(row[1]) >= 43


def test_canva_callback_rejects_unknown_state(canva_env):
    owner_login(canva_env)
    response = canva_env.get("/api/v1/canva/callback?code=fake&state=not-stored")
    assert response.status_code == 400
    assert "state" in response.json()["detail"].lower()


def test_canva_pdf_import_requires_a_valid_pdf_and_session(canva_env):
    no_session = canva_env.post("/api/v1/canva/import-pdf", content=b"not a pdf")
    assert no_session.status_code == 401

    owner_login(canva_env)
    invalid = canva_env.post("/api/v1/canva/import-pdf", content=b"not a pdf")
    assert invalid.status_code == 415

    oversized = canva_env.post("/api/v1/canva/import-pdf", content=b"%PDF-" + b"x" * (15 * 1024 * 1024))
    assert oversized.status_code == 413


def test_canva_token_is_encrypted_at_rest(canva_env):
    sid = "test-session-id"
    payload = {"access_token": "sensitive-token-value", "refresh_token": "refresh-value"}
    encrypted = api._fernet().encrypt(json.dumps(payload).encode())
    with api._db() as conn:
        conn.execute("INSERT INTO canva_tokens(sid, token, updated) VALUES(?,?,?)", (sid, encrypted, 123))
    with sqlite3.connect(api.DB_PATH) as conn:
        stored = conn.execute("SELECT token FROM canva_tokens WHERE sid=?", (sid,)).fetchone()[0]
    assert b"sensitive-token-value" not in stored
    assert api._token_for(sid) == payload

def test_canva_pdf_import_calls_design_import_api(canva_env, monkeypatch):
    sid = "test-session-id"
    headers = {"Authorization": "Bearer " + api._issue_api_token(sid)}
    async def fake_access_token(_sid):
        assert _sid == sid
        return "fake-access-token"

    class FakeResponse:
        def __init__(self, payload):
            self.payload = payload
        @property
        def is_error(self):
            return False
        def json(self):
            return self.payload

    class FakeClient:
        async def __aenter__(self):
            return self
        async def __aexit__(self, *args):
            return False
        async def post(self, url, headers, content):
            assert url == "https://api.canva.com/rest/v1/imports"
            assert headers["Authorization"] == "Bearer fake-access-token"
            assert headers["Content-Type"] == "application/octet-stream"
            metadata = json.loads(headers["Import-Metadata"])
            assert base64.b64decode(metadata["title_base64"]).decode() == "Rayyan Resume"
            assert metadata["mime_type"] == "application/pdf"
            assert content.startswith(b"%PDF-")
            return FakeResponse({"job": {"id": "job-123", "status": "success", "result": {"designs": [{"id": "design-123", "urls": {"edit_url": "https://www.canva.com/design/edit"}}]}}})

    monkeypatch.setattr(api, "_access_token", fake_access_token)
    monkeypatch.setattr(api.httpx, "AsyncClient", lambda **kwargs: FakeClient())
    response = canva_env.post("/api/v1/canva/import-pdf?title=Rayyan%20Resume", headers=headers, content=b"%PDF-1.7 test")
    assert response.status_code == 200
    assert response.json()["status"] == "success"
    assert response.json()["designs"][0]["id"] == "design-123"

def test_canva_exchange_code_is_single_use_and_bearer_token_works(canva_env):
    import hashlib
    import secrets
    import time

    sid = "exchange-session"
    code = secrets.token_urlsafe(36)
    encrypted = api._fernet().encrypt(json.dumps({"access_token": "test-access"}).encode())
    with api._db() as conn:
        conn.execute("INSERT INTO canva_tokens(sid, token, updated) VALUES(?,?,?)", (sid, encrypted, int(time.time())))
        conn.execute("INSERT INTO canva_exchange(code_hash, sid, expires) VALUES(?,?,?)", (hashlib.sha256(code.encode()).hexdigest(), sid, int(time.time()) + 60))

    response = canva_env.post("/api/v1/canva/exchange", json={"code": code})
    assert response.status_code == 200
    token = response.json()["api_token"]
    assert response.json()["expires_in"] == 3600

    status = canva_env.get("/api/v1/canva/status", headers={"Authorization": "Bearer " + token})
    assert status.status_code == 200
    assert status.json() == {"configured": True, "connected": True}

    replay = canva_env.post("/api/v1/canva/exchange", json={"code": code})
    assert replay.status_code == 400
