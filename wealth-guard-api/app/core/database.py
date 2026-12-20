"""Database configuration and session management."""

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings


class Base(DeclarativeBase):
    """Base class for all database models."""
    pass


class BaseModelMixin:
    """Mixin providing serialization helpers for SQLAlchemy models."""

    def to_dict(self, exclude: set = None) -> dict:
        """Convert model instance to dictionary."""
        exclude = exclude or set()
        result = {}
        for col in self.__table__.columns:
            if col.name not in exclude:
                value = getattr(self, col.name)
                # Convert UUID, datetime, Decimal to string for JSON serialization
                if hasattr(value, 'isoformat'):
                    value = value.isoformat()
                elif hasattr(value, '__str__') and not isinstance(value, (str, int, float, bool, type(None))):
                    value = str(value)
                result[col.name] = value
        return result


# Create async engine
_db_url = settings.DATABASE_URL
_engine_kwargs: dict = {
    "echo": settings.DEBUG,
}
if not _db_url.startswith("sqlite"):
    if "sslmode=" in _db_url:
        # asyncpg uses connect_args={"ssl": "require"} instead of libpq's sslmode query param
        from urllib.parse import urlparse, parse_qs, urlencode, urlunparse
        parsed = urlparse(_db_url)
        qs = parse_qs(parsed.query)
        ssl_mode = qs.pop("sslmode", [None])[0]
        qs.pop("channel_binding", None)
        _db_url = urlunparse(parsed._replace(query=urlencode(qs, doseq=True)))
        if ssl_mode in ("require", "verify-ca", "verify-full"):
            _engine_kwargs["connect_args"] = {"ssl": "require"}
    _engine_kwargs.update({
        "pool_size": settings.DATABASE_POOL_SIZE,
        "max_overflow": settings.DATABASE_MAX_OVERFLOW,
        "pool_pre_ping": True,
        "pool_recycle": 3600,
    })

engine: AsyncEngine = create_async_engine(
    _db_url,
    **_engine_kwargs,
)

# Create async session factory
AsyncSessionLocal = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency for getting database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# Aliases used across the API routers
get_db_session = get_db


@asynccontextmanager
async def get_db_context() -> AsyncGenerator[AsyncSession, None]:
    """Context manager for getting database session outside of FastAPI dependencies."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


async def init_db() -> None:
    """Initialize database - create all tables."""
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        import structlog
        logger = structlog.get_logger()
        logger.warning("database_init_warning", detail=str(e))


async def close_db() -> None:
    """Close database connections."""
    await engine.dispose()