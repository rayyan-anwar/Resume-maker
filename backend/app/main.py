from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import time
from pathlib import Path
from contextlib import contextmanager
from urllib.parse import urlencode

import httpx
from cryptography.fernet import Fernet, InvalidToken
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from pydantic import BaseModel, Field
from backend.app.analyzer import analyze

app = FastAPI(title="Resume Studio API", version="0.2.0", description="Resume tools and secure Canva Connect OAuth.")
_allowed_origins = [x.strip() for x in os.getenv("FORMA_ALLOWED_ORIGINS", "https://rayyan-anwar.github.io").split(",") if x.strip()]
app.add_middleware(CORSMiddleware, allow_origins=_allowed_origins, allow_credentials=True, allow_methods=["GET", "POST"], allow_headers=["Content-Type", "Authorization"])

class AnalysisRequest(BaseModel):
    resume: str = Field(min_length=1, max_length=100000)
    job_description: str = Field(min_length=1, max_length=100000)

@app.get("/health")
def health():
    return {"status": "ok", "service": "resume-studio"}

@app.post("/api/v1/analyze")
def run_analysis(req: AnalysisRequest):
    try:
        digest = hashlib.sha256((req.resume.strip() + "\0" + req.job_description.strip()).encode("utf-8")).hexdigest()
        cache_key = "forma:analysis:v1:" + digest
        from backend.app.cache import get_json, set_json
        cached = get_json(cache_key)
        if cached is not None:
            return cached
        result = analyze(req.resume, req.job_description)
        set_json(cache_key, result, ttl=600)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

# Canva Connect uses OAuth authorization code + PKCE. Tokens are encrypted at rest.
DB_PATH = Path(os.getenv("FORMA_CANVA_DB", "/data/forma_canva.sqlite3" if Path("/data").exists() else "forma_canva.sqlite3"))
DB_PATH.parent.mkdir(parents=True, exist_ok=True)

@contextmanager
def _db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("CREATE TABLE IF NOT EXISTS canva_pending (state TEXT PRIMARY KEY, sid TEXT NOT NULL, verifier TEXT NOT NULL, expires INTEGER NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS canva_tokens (sid TEXT PRIMARY KEY, token BLOB NOT NULL, updated INTEGER NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS canva_exchange (code_hash TEXT PRIMARY KEY, sid TEXT NOT NULL, expires INTEGER NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS ai_google_pending (state TEXT PRIMARY KEY, sid TEXT NOT NULL, expires INTEGER NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS ai_google_tokens (sid TEXT PRIMARY KEY, token BLOB NOT NULL, updated INTEGER NOT NULL)")
        conn.execute("CREATE TABLE IF NOT EXISTS ai_google_exchange (code_hash TEXT PRIMARY KEY, sid TEXT NOT NULL, expires INTEGER NOT NULL)")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def _config():
    return {key: os.getenv(key, "").strip() for key in ("CANVA_CLIENT_ID", "CANVA_CLIENT_SECRET", "CANVA_REDIRECT_URI", "CANVA_SESSION_SECRET", "CANVA_TOKEN_ENCRYPTION_KEY")}

def _ready():
    c = _config()
    return all(c.values())

def _fernet():
    try:
        return Fernet(_config()["CANVA_TOKEN_ENCRYPTION_KEY"].encode())
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Canva token encryption is not configured correctly.") from exc

def _sign(value: str) -> str:
    secret = _config()["CANVA_SESSION_SECRET"].encode()
    if not secret:
        raise HTTPException(status_code=503, detail="Canva session secret is not configured.")
    sig = hmac.new(secret, value.encode(), hashlib.sha256).digest()
    return value + "." + base64.urlsafe_b64encode(sig).decode().rstrip("=")

def _unsign(value: str | None) -> str | None:
    if not value or "." not in value:
        return None
    raw, supplied = value.rsplit(".", 1)
    expected = _sign(raw).rsplit(".", 1)[1]
    return raw if hmac.compare_digest(supplied, expected) else None

def _session(request: Request, response: Response) -> str:
    sid = _unsign(request.cookies.get("forma_canva_sid"))
    if not sid:
        sid = secrets.token_urlsafe(32)
        response.set_cookie("forma_canva_sid", _sign(sid), httponly=True, secure=True, samesite="none", max_age=60*60*24*30, path="/")
    return sid

def _token_for(sid: str) -> dict | None:
    with _db() as conn:
        row = conn.execute("SELECT token FROM canva_tokens WHERE sid=?", (sid,)).fetchone()
    if not row:
        return None
    try:
        return json.loads(_fernet().decrypt(row["token"]).decode())
    except (InvalidToken, ValueError):
        raise HTTPException(status_code=503, detail="Stored Canva token could not be decrypted. Check the configured encryption key.")

class CanvaExchangeRequest(BaseModel):
    code: str = Field(min_length=30, max_length=160)
class GoogleAIExchangeRequest(BaseModel):
    code: str = Field(min_length=30, max_length=180)
class CanvaAdminLogin(BaseModel):
    key: str = Field(min_length=1, max_length=512)

def _admin_sid(request: Request) -> str | None:
    expiry = _unsign(request.cookies.get("forma_canva_admin"))
    sid = _unsign(request.cookies.get("forma_canva_sid"))
    try:
        if expiry and int(expiry) >= int(time.time()) and sid:
            return sid
    except (TypeError, ValueError):
        pass
    return None

def _require_admin(request: Request) -> str:
    authorization = request.headers.get("authorization", "")
    sid = None
    if authorization.lower().startswith("bearer "):
        payload = _unsign(authorization[7:].strip())
        if payload:
            try:
                decoded = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
                data = json.loads(decoded)
                if int(data.get("expires_at", 0)) >= int(time.time()) and data.get("sid"):
                    sid = str(data["sid"])
            except (ValueError, TypeError, json.JSONDecodeError):
                sid = None
    if not sid:
        sid = _admin_sid(request)
    if not sid:
        raise HTTPException(status_code=401, detail="Owner-only Canva console. Sign in with the Forma admin key.")
    return sid

@app.post("/api/v1/admin/session")
def admin_session(request: Request, body: CanvaAdminLogin, response: Response):
    configured_key = os.getenv("FORMA_CANVA_ADMIN_KEY", "")
    if not configured_key:
        raise HTTPException(status_code=503, detail="Set FORMA_CANVA_ADMIN_KEY in the backend secret manager first.")
    if not hmac.compare_digest(body.key, configured_key):
        raise HTTPException(status_code=401, detail="Invalid Forma admin key.")
    if not _config()["CANVA_SESSION_SECRET"]:
        raise HTTPException(status_code=503, detail="Canva session signing secret is not configured.")
    sid = _session(request, response)
    response.set_cookie("forma_canva_admin", _sign(str(int(time.time()) + 43200)), httponly=True, secure=True, samesite="none", max_age=43200, path="/")
    response.headers["Cache-Control"] = "no-store"
    return {"authenticated": True, "expires_in": 43200}

@app.get("/api/v1/admin/status")
def admin_status(request: Request):
    return {"authenticated": bool(_admin_sid(request))}

@app.post("/api/v1/admin/logout")
def admin_logout(request: Request, response: Response):
    sid = _admin_sid(request)
    if sid:
        with _db() as conn:
            conn.execute("DELETE FROM canva_tokens WHERE sid=?", (sid,))
    response.delete_cookie("forma_canva_admin", path="/", secure=True, httponly=True, samesite="none")
    response.delete_cookie("forma_canva_sid", path="/", secure=True, httponly=True, samesite="none")
    return {"authenticated": False}


def _sid_from_request(request: Request) -> str | None:
    authorization = request.headers.get("authorization", "")
    if authorization.lower().startswith("bearer "):
        payload = _unsign(authorization[7:].strip())
        if payload:
            try:
                decoded = base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4))
                data = json.loads(decoded)
                if int(data.get("expires_at", 0)) >= int(time.time()) and data.get("sid"):
                    return str(data["sid"])
            except (ValueError, TypeError, json.JSONDecodeError):
                pass
    return _unsign(request.cookies.get("forma_canva_sid"))


def _issue_api_token(sid: str) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"sid": sid, "expires_at": int(time.time()) + 3600}, separators=(",", ":")).encode()).decode().rstrip("=")
    return _sign(payload)


@app.post("/api/v1/canva/exchange")
def canva_exchange(request: Request, body: CanvaExchangeRequest, response: Response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    code_hash = hashlib.sha256(body.code.encode()).hexdigest()
    with _db() as conn:
        row = conn.execute("SELECT sid FROM canva_exchange WHERE code_hash=? AND expires>=?", (code_hash, int(time.time()))).fetchone()
        conn.execute("DELETE FROM canva_exchange WHERE code_hash=?", (code_hash,))
    if not row:
        raise HTTPException(status_code=400, detail="Canva connection code is invalid or expired. Reconnect your account.")
    return {"api_token": _issue_api_token(row["sid"]), "expires_in": 3600}

async def _access_token(sid: str) -> str:
    data = _token_for(sid)
    if not data:
        raise HTTPException(status_code=401, detail="Connect a Canva account first.")
    if data.get("expires_at", 0) < time.time() + 60 and data.get("refresh_token"):
        cfg = _config()
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.post("https://api.canva.com/rest/v1/oauth/token", auth=(cfg["CANVA_CLIENT_ID"], cfg["CANVA_CLIENT_SECRET"]), data={"grant_type":"refresh_token", "refresh_token":data["refresh_token"]})
        if response.is_error:
            raise HTTPException(status_code=401, detail="Canva session expired. Reconnect your Canva account.")
        fresh = response.json()
        data.update(fresh)
        data["expires_at"] = time.time() + int(fresh.get("expires_in", 3600))
        encrypted = _fernet().encrypt(json.dumps(data).encode())
        with _db() as conn:
            conn.execute("INSERT OR REPLACE INTO canva_tokens(sid,token,updated) VALUES(?,?,?)", (sid, encrypted, int(time.time())))
    return data["access_token"]


# Google Cloud OAuth grants Vertex AI API access, not ordinary Google sign-in.
def _google_ai_config():
    return {key: os.getenv(key, "").strip() for key in ("GOOGLE_AI_CLIENT_ID", "GOOGLE_AI_CLIENT_SECRET", "GOOGLE_AI_REDIRECT_URI", "FORMA_AI_TOKEN_ENCRYPTION_KEY")}

def _google_ai_fernet():
    try:
        key = _google_ai_config()["FORMA_AI_TOKEN_ENCRYPTION_KEY"]
        if not key:
            raise ValueError("missing key")
        return Fernet(key.encode())
    except Exception as exc:
        raise HTTPException(status_code=503, detail="Google AI token encryption is not configured.") from exc

def _google_ai_sid(request: Request) -> str:
    authorization = request.headers.get("authorization", "")
    token = authorization[7:].strip() if authorization.lower().startswith("bearer ") else ""
    payload = _unsign(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Google Cloud AI session expired. Connect again.")
    try:
        data = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
        if int(data.get("expires_at", 0)) < int(time.time()) or not data.get("sid"):
            raise ValueError()
        return str(data["sid"])
    except (ValueError, TypeError, json.JSONDecodeError):
        raise HTTPException(status_code=401, detail="Google Cloud AI session expired. Connect again.")

def _google_ai_token_for(sid: str) -> dict | None:
    with _db() as conn:
        row = conn.execute("SELECT token FROM ai_google_tokens WHERE sid=?", (sid,)).fetchone()
    if not row:
        return None
    try:
        return json.loads(_google_ai_fernet().decrypt(row["token"]).decode())
    except (InvalidToken, ValueError):
        raise HTTPException(status_code=503, detail="Stored Google AI credentials could not be decrypted.")

def _issue_google_ai_session(sid: str) -> str:
    payload = base64.urlsafe_b64encode(json.dumps({"sid": sid, "expires_at": int(time.time()) + 3600}, separators=(",", ":")).encode()).decode().rstrip("=")
    return _sign(payload)

@app.get("/api/v1/ai/google/status")
def google_ai_status():
    cfg = _google_ai_config()
    return {"configured": all(cfg.values()) and bool(_config()["CANVA_SESSION_SECRET"]), "provider": "Google Cloud Vertex AI", "scope": "https://www.googleapis.com/auth/cloud-platform"}

@app.get("/api/v1/ai/google/authorize")
def google_ai_authorize(request: Request, response: Response):
    cfg = _google_ai_config()
    if not all(cfg.values()):
        raise HTTPException(status_code=503, detail="Google Cloud OAuth is not configured. Add GOOGLE_AI_CLIENT_ID, GOOGLE_AI_CLIENT_SECRET, GOOGLE_AI_REDIRECT_URI and FORMA_AI_TOKEN_ENCRYPTION_KEY in Render.")
    if not _config()["CANVA_SESSION_SECRET"]:
        raise HTTPException(status_code=503, detail="Session signing secret is not configured.")
    sid = _session(request, response)
    state = secrets.token_urlsafe(32)
    with _db() as conn:
        conn.execute("DELETE FROM ai_google_pending WHERE expires < ?", (int(time.time()),))
        conn.execute("INSERT INTO ai_google_pending(state,sid,expires) VALUES(?,?,?)", (state, sid, int(time.time()) + 600))
    params = {"client_id": cfg["GOOGLE_AI_CLIENT_ID"], "redirect_uri": cfg["GOOGLE_AI_REDIRECT_URI"], "response_type": "code", "scope": "https://www.googleapis.com/auth/cloud-platform", "access_type": "offline", "prompt": "consent", "state": state}
    redirect = RedirectResponse("https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params), status_code=302)
    redirect.set_cookie("forma_canva_sid", _sign(sid), httponly=True, secure=True, samesite="none", max_age=60*60*24*30, path="/")
    return redirect

@app.get("/api/v1/ai/google/callback")
async def google_ai_callback(request: Request, code: str | None = None, state: str | None = None, error: str | None = None):
    front = os.getenv("GOOGLE_AI_FRONTEND_URL", "https://rayyan-anwar.github.io/Resume-maker/")
    if error:
        return RedirectResponse(front + "?ai_google=error")
    sid = _unsign(request.cookies.get("forma_canva_sid"))
    if not code or not state or not sid:
        raise HTTPException(status_code=400, detail="Google authorization response is incomplete. Restart the connection.")
    with _db() as conn:
        row = conn.execute("SELECT sid FROM ai_google_pending WHERE state=? AND expires>=?", (state, int(time.time()))).fetchone()
        conn.execute("DELETE FROM ai_google_pending WHERE state=?", (state,))
    if not row or not hmac.compare_digest(row["sid"], sid):
        raise HTTPException(status_code=400, detail="Google authorization state could not be verified.")
    cfg = _google_ai_config()
    async with httpx.AsyncClient(timeout=25) as client:
        result = await client.post("https://oauth2.googleapis.com/token", data={"code": code, "client_id": cfg["GOOGLE_AI_CLIENT_ID"], "client_secret": cfg["GOOGLE_AI_CLIENT_SECRET"], "redirect_uri": cfg["GOOGLE_AI_REDIRECT_URI"], "grant_type": "authorization_code"})
    if result.is_error:
        raise HTTPException(status_code=502, detail="Google token exchange failed. Check OAuth redirect URI and credentials.")
    token = result.json()
    token["expires_at"] = time.time() + int(token.get("expires_in", 3600))
    encrypted = _google_ai_fernet().encrypt(json.dumps(token).encode())
    with _db() as conn:
        conn.execute("INSERT OR REPLACE INTO ai_google_tokens(sid,token,updated) VALUES(?,?,?)", (sid, encrypted, int(time.time())))
        conn.execute("DELETE FROM ai_google_exchange WHERE expires < ?", (int(time.time()),))
        exchange_code = secrets.token_urlsafe(36)
        conn.execute("INSERT INTO ai_google_exchange(code_hash,sid,expires) VALUES(?,?,?)", (hashlib.sha256(exchange_code.encode()).hexdigest(), sid, int(time.time()) + 90))
    return RedirectResponse(front + "?ai_google_code=" + exchange_code, status_code=302)

@app.post("/api/v1/ai/google/exchange")
def google_ai_exchange(body: GoogleAIExchangeRequest, response: Response):
    response.headers["Cache-Control"] = "no-store"
    digest = hashlib.sha256(body.code.encode()).hexdigest()
    with _db() as conn:
        row = conn.execute("SELECT sid FROM ai_google_exchange WHERE code_hash=? AND expires>=?", (digest, int(time.time()))).fetchone()
        conn.execute("DELETE FROM ai_google_exchange WHERE code_hash=?", (digest,))
    if not row:
        raise HTTPException(status_code=400, detail="Google connection code is invalid or expired.")
    return {"session_token": _issue_google_ai_session(row["sid"]), "expires_in": 3600}

@app.get("/api/v1/ai/google/token")
async def google_ai_access_token(request: Request, response: Response):
    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"
    sid = _google_ai_sid(request)
    data = _google_ai_token_for(sid)
    if not data:
        raise HTTPException(status_code=401, detail="Connect Google Cloud first.")
    if data.get("expires_at", 0) < time.time() + 60:
        refresh = data.get("refresh_token")
        if not refresh:
            raise HTTPException(status_code=401, detail="Google Cloud session expired. Reconnect.")
        cfg = _google_ai_config()
        async with httpx.AsyncClient(timeout=20) as client:
            result = await client.post("https://oauth2.googleapis.com/token", data={"client_id": cfg["GOOGLE_AI_CLIENT_ID"], "client_secret": cfg["GOOGLE_AI_CLIENT_SECRET"], "refresh_token": refresh, "grant_type": "refresh_token"})
        if result.is_error:
            raise HTTPException(status_code=401, detail="Google Cloud authorization expired. Reconnect.")
        fresh = result.json()
        data.update(fresh)
        data["expires_at"] = time.time() + int(fresh.get("expires_in", 3600))
        encrypted = _google_ai_fernet().encrypt(json.dumps(data).encode())
        with _db() as conn:
            conn.execute("INSERT OR REPLACE INTO ai_google_tokens(sid,token,updated) VALUES(?,?,?)", (sid, encrypted, int(time.time())))
    return {"access_token": data["access_token"], "expires_in": max(0, int(data["expires_at"] - time.time()))}

@app.post("/api/v1/ai/google/disconnect")
def google_ai_disconnect(request: Request):
    sid = _google_ai_sid(request)
    with _db() as conn:
        conn.execute("DELETE FROM ai_google_tokens WHERE sid=?", (sid,))
    return {"connected": False}

@app.get("/api/v1/canva/status")
def canva_status(request: Request, response: Response):
    cfg = _config()
    configured = _ready()
    sid = _sid_from_request(request)
    return {"configured": configured, "connected": bool(configured and sid and _token_for(sid))}

@app.get("/api/v1/canva/authorize")
def canva_authorize(request: Request, response: Response):
    _require_admin(request)
    if not _ready():
        raise HTTPException(status_code=503, detail="Canva Developer credentials are not configured.")
    sid = _session(request, response)
    state, verifier = secrets.token_urlsafe(32), secrets.token_urlsafe(64)
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
    with _db() as conn:
        conn.execute("DELETE FROM canva_pending WHERE expires < ?", (int(time.time()),))
        conn.execute("INSERT INTO canva_pending(state,sid,verifier,expires) VALUES(?,?,?,?)", (state,sid,verifier,int(time.time())+600))
    cfg = _config()
    params = {"client_id":cfg["CANVA_CLIENT_ID"],"response_type":"code","scope":"design:meta:read design:content:write","code_challenge":challenge,"code_challenge_method":"S256","state":state,"redirect_uri":cfg["CANVA_REDIRECT_URI"]}
    redirect = RedirectResponse("https://www.canva.com/api/oauth/authorize?"+urlencode(params), status_code=302)
    if not _unsign(request.cookies.get("forma_canva_sid")):
        redirect.set_cookie("forma_canva_sid", _sign(sid), httponly=True, secure=True, samesite="none", max_age=60*60*24*30, path="/")
    return redirect

@app.get("/api/v1/canva/callback")
async def canva_callback(request: Request, code: str | None = None, state: str | None = None, error: str | None = None):
    front = os.getenv("FORMA_FRONTEND_URL", "https://rayyan-anwar.github.io/Resume-maker/admin-canva.html")
    if error:
        return RedirectResponse(front+"?canva=error")
    if not code or not state:
        raise HTTPException(status_code=400, detail="Canva authorization response is incomplete.")
    with _db() as conn:
        row = conn.execute("SELECT sid,verifier FROM canva_pending WHERE state=? AND expires>=?", (state,int(time.time()))).fetchone()
        conn.execute("DELETE FROM canva_pending WHERE state=?", (state,))
    sid = _require_admin(request)
    if not row or not hmac.compare_digest(row["sid"], sid):
        raise HTTPException(status_code=400, detail="Canva authorization state could not be verified. Please reconnect.")
    cfg = _config()
    async with httpx.AsyncClient(timeout=25) as client:
        token_response = await client.post("https://api.canva.com/rest/v1/oauth/token", auth=(cfg["CANVA_CLIENT_ID"],cfg["CANVA_CLIENT_SECRET"]), data={"grant_type":"authorization_code","code":code,"redirect_uri":cfg["CANVA_REDIRECT_URI"],"code_verifier":row["verifier"]})
    if token_response.is_error:
        raise HTTPException(status_code=502, detail="Canva token exchange failed. Check the registered redirect URL and app credentials.")
    token = token_response.json()
    token["expires_at"] = time.time()+int(token.get("expires_in",3600))
    encrypted = _fernet().encrypt(json.dumps(token).encode())
    with _db() as conn:
        conn.execute("INSERT OR REPLACE INTO canva_tokens(sid,token,updated) VALUES(?,?,?)", (sid,encrypted,int(time.time())))
    exchange_code = secrets.token_urlsafe(36)
    code_hash = hashlib.sha256(exchange_code.encode()).hexdigest()
    with _db() as conn:
        conn.execute("DELETE FROM canva_exchange WHERE expires < ?", (int(time.time()),))
        conn.execute("INSERT INTO canva_exchange(code_hash,sid,expires) VALUES(?,?,?)", (code_hash,sid,int(time.time())+90))
    return RedirectResponse(front+"?canva=connected&canva_code="+exchange_code, status_code=302)

@app.get("/api/v1/canva/designs")
async def canva_designs(request: Request):
    sid = _require_admin(request)
    token = await _access_token(sid)
    async with httpx.AsyncClient(timeout=20) as client:
        result = await client.get("https://api.canva.com/rest/v1/designs", headers={"Authorization":"Bearer "+token})
    if result.is_error:
        raise HTTPException(status_code=502, detail="Canva could not return your designs. Check the granted scopes.")
    return result.json()

@app.post("/api/v1/canva/disconnect")
def canva_disconnect(request: Request):
    sid = _require_admin(request)
    if sid:
        with _db() as conn:
            conn.execute("DELETE FROM canva_tokens WHERE sid=?", (sid,))
    return {"connected": False}

@app.post("/api/v1/canva/import-pdf")
async def canva_import_pdf(request: Request, title: str = "Forma Resume"):
    sid = _require_admin(request)
    pdf = await request.body()
    if len(pdf) > 15 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Resume PDF must be 15 MB or smaller.")
    if not pdf.startswith(b"%PDF-"):
        raise HTTPException(status_code=415, detail="A valid PDF file is required.")
    title = (title.strip() or "Forma Resume")[:50]
    token = await _access_token(sid)
    metadata = {"title_base64": base64.b64encode(title.encode("utf-8")).decode("ascii"), "mime_type": "application/pdf"}
    async with httpx.AsyncClient(timeout=30) as client:
        created = await client.post("https://api.canva.com/rest/v1/imports", headers={"Authorization": "Bearer " + token, "Content-Type": "application/octet-stream", "Import-Metadata": json.dumps(metadata, separators=(",", ":"))}, content=pdf)
    if created.is_error:
        raise HTTPException(status_code=502, detail="Canva could not start the PDF import. Confirm design:content:write is enabled.")
    job = created.json().get("job", {})
    job_id = job.get("id")
    if not job_id:
        raise HTTPException(status_code=502, detail="Canva returned an incomplete import job.")
    for _ in range(12):
        if job.get("status") in ("success", "failed"):
            break
        await asyncio.sleep(2)
        async with httpx.AsyncClient(timeout=20) as client:
            checked = await client.get("https://api.canva.com/rest/v1/imports/" + job_id, headers={"Authorization": "Bearer " + token})
        if checked.is_error:
            raise HTTPException(status_code=502, detail="Could not check Canva import progress.")
        job = checked.json().get("job", {})
    return {"status": job.get("status", "in_progress"), "job_id": job_id, "designs": (job.get("result") or {}).get("designs", []), "error": job.get("error")}


@app.get("/api/v1/canva/imports/{job_id}")
async def canva_import_status(job_id: str, request: Request):
    sid = _require_admin(request)
    if not job_id or len(job_id) > 200 or any(ch not in "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_" for ch in job_id):
        raise HTTPException(status_code=400, detail="Invalid Canva import job ID.")
    token = await _access_token(sid)
    async with httpx.AsyncClient(timeout=20) as client:
        result = await client.get("https://api.canva.com/rest/v1/imports/" + job_id, headers={"Authorization": "Bearer " + token})
    if result.is_error:
        raise HTTPException(status_code=502, detail="Could not check Canva import progress.")
    job = result.json().get("job", {})
    return {"status": job.get("status", "in_progress"), "job_id": job_id, "designs": (job.get("result") or {}).get("designs", []), "error": job.get("error")}
