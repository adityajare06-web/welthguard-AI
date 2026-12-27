"""Redis caching helper with graceful in-memory TTL fallback."""

import json
import time
from typing import Any, Dict, Optional, Tuple

import redis.asyncio as aioredis
import structlog

from app.core.config import settings

logger = structlog.get_logger()

_redis_client: Optional[aioredis.Redis] = None
_redis_unavailable_until: float = 0.0
_memory_cache: Dict[str, Tuple[float, str]] = {}


async def _get_redis() -> Optional[aioredis.Redis]:
    """Return an active Redis client, or None if Redis is unreachable."""
    global _redis_client, _redis_unavailable_until
    now = time.monotonic()
    if now < _redis_unavailable_until:
        return None
    if _redis_client is None:
        try:
            _redis_client = aioredis.from_url(
                settings.REDIS_URL,
                db=settings.REDIS_CACHE_DB,
                decode_responses=True,
                socket_connect_timeout=1.5,
                socket_timeout=1.5,
            )
            await _redis_client.ping()
        except Exception as exc:
            logger.debug("redis_cache_unavailable", detail=str(exc))
            _redis_client = None
            _redis_unavailable_until = now + 60.0
            return None
    return _redis_client


async def cache_get(key: str) -> Optional[Any]:
    """Retrieve JSON-serialized value from Redis (or in-memory fallback)."""
    client = await _get_redis()
    if client is not None:
        try:
            raw = await client.get(key)
            return json.loads(raw) if raw is not None else None
        except Exception:
            pass

    entry = _memory_cache.get(key)
    if entry is not None:
        expires_at, raw = entry
        if time.monotonic() < expires_at:
            try:
                return json.loads(raw)
            except Exception:
                return None
        _memory_cache.pop(key, None)
    return None


async def cache_set(key: str, value: Any, ttl: int = 60) -> None:
    """Store JSON-serializable value in Redis (and in-memory fallback)."""
    try:
        raw = json.dumps(value, default=str)
    except Exception:
        return

    client = await _get_redis()
    if client is not None:
        try:
            await client.setex(key, ttl, raw)
            return
        except Exception:
            pass

    _memory_cache[key] = (time.monotonic() + ttl, raw)


async def cache_delete(key: str) -> None:
    """Delete a single cache key."""
    _memory_cache.pop(key, None)
    client = await _get_redis()
    if client is not None:
        try:
            await client.delete(key)
        except Exception:
            pass


async def cache_delete_prefix(prefix: str) -> None:
    """Invalidate all keys matching a prefix."""
    for k in [k for k in _memory_cache if k.startswith(prefix)]:
        _memory_cache.pop(k, None)

    client = await _get_redis()
    if client is not None:
        try:
            keys = [k async for k in client.scan_iter(match=f"{prefix}*")]
            if keys:
                await client.delete(*keys)
        except Exception:
            pass


async def close_cache() -> None:
    """Close Redis connection cleanly on shutdown."""
    global _redis_client
    if _redis_client is not None:
        try:
            await _redis_client.aclose()
        except Exception:
            pass
        _redis_client = None
