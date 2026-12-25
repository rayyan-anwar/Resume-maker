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
    monkeypatch.setenv("FORMA_FRONTEND_URL", "https://forma.example.test/")
    monkeypatch.setattr(api, "DB_PATH", tmp_path / "canva.sqlite3")
    return TestClient(api.app, follow_redirects=False)


def test_canva_status_reports_unconfigured_without_secrets(monkeypatch):
    for key in ("CANVA_CLIENT_ID", "CANVA_CLIENT_SECRET", "CANVA_REDIRECT_URI", "CANVA_SESSION_SECRET", "CANVA_TOKEN_ENCRYPTION_KEY"):
        monkeypatch.delenv(key, raising=False)
    client = TestClient(api.app)
    response = client.get("/api/v1/canva/status")
    assert response.status_code == 200
    assert response.json() == {"configured": False, "connected": False}


def test_canva_authorize_uses_pkce_s256_and_persists_state(canva_env):
    response = canva_env.get("/api/v1/canva/authorize")
    assert response.status_code == 302
    location = response.headers["location"]
    query = parse_qs(urlparse(location).query)
    assert urlparse(location).netloc == "www.canva.com"
    assert query["code_challenge_method"] == ["S256"]
    assert query["response_type"] == ["code"]
    assert query["client_id"] == ["test-client"]
    assert query["scope"] == ["design:meta:read design:content:read design:content:write"]
    assert response.headers.get("set-cookie")
    assert "Secure" in response.headers["set-cookie"]
    assert "HttpOnly" in response.headers["set-cookie"]
    state = query["state"][0]
    with sqlite3.connect(api.DB_PATH) as conn:
        row = conn.execute("SELECT state, verifier FROM canva_pending WHERE state=?", (state,)).fetchone()
    assert row and len(row[1]) >= 43


def test_canva_callback_rejects_unknown_state(canva_env):
    response = canva_env.get("/api/v1/canva/callback?code=fake&state=not-stored")
    assert response.status_code == 400
    assert "state" in response.json()["detail"].lower()


def test_canva_pdf_import_requires_a_valid_pdf_and_session(canva_env):
    no_session = canva_env.post("/api/v1/canva/import-pdf", content=b"not a pdf")
    assert no_session.status_code == 401

    sid = "test-session-id"
    canva_env.cookies.set("forma_canva_sid", api._sign(sid), domain="testserver.local", path="/")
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
