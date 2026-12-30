from backend.app import cache


class FakeRedis:
    def __init__(self):
        self.values = {}

    def get(self, key):
        return self.values.get(key)

    def setex(self, key, ttl, value):
        self.values[key] = value
        self.ttl = ttl


def test_json_cache_round_trip(monkeypatch):
    fake = FakeRedis()
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    monkeypatch.setattr(cache, "_client", fake)
    monkeypatch.setattr(cache, "_client_url", "redis://localhost:6379/0")
    payload = {"score": 82, "matched_skills": ["python"]}
    cache.set_json("forma:test", payload, ttl=120)
    assert cache.get_json("forma:test") == payload
    assert fake.ttl == 120


def test_cache_is_optional_without_redis_url(monkeypatch):
    monkeypatch.delenv("REDIS_URL", raising=False)
    assert cache.get_json("forma:missing") is None
    cache.set_json("forma:missing", {"ok": True})
