"""Optional Redis JSON cache with a safe no-Redis fallback."""
from __future__ import annotations

import json
import os
from typing import Any

from redis import Redis

_client: Redis | None = None
_client_url: str | None = None


def _redis_client() -> Redis | None:
    global _client, _client_url
    url = os.getenv("REDIS_URL", "").strip()
    if not url:
        return None
    if _client is None or _client_url != url:
        if _client is not None:
            try:
                _client.close()
            except Exception:
                pass
        _client = Redis.from_url(
            url,
            decode_responses=True,
            socket_connect_timeout=1,
            socket_timeout=1,
            health_check_interval=30,
        )
        _client_url = url
    return _client


def get_json(key: str) -> Any | None:
    try:
        client = _redis_client()
        if client is None:
            return None
        value = client.get(key)
        return json.loads(value) if value else None
    except Exception:
        return None


def set_json(key: str, value: Any, ttl: int = 600) -> None:
    try:
        client = _redis_client()
        if client is None:
            return
        client.setex(key, max(1, int(ttl)), json.dumps(value, separators=(",", ":")))
    except Exception:
        return
