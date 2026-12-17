"""FastAPI dependencies for API v1."""

import uuid
from typing import Optional, AsyncGenerator, Generic, TypeVar, List, Any
from fastapi import Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from jose import jwt, JWTError

T = TypeVar("T")

from app.core.config import settings
from app.core.database import get_db, AsyncSessionLocal
from app.core.security import decode_token, verify_token_type
from app.core.exceptions import AuthenticationError, AuthorizationError
from app.models.user import User
from sqlalchemy import select


# =============================================================================
# Database Dependencies
# =============================================================================

async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    """Get database session."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()


# =============================================================================
# Authentication Dependencies
# =============================================================================

async def get_current_user_id(
    authorization: Optional[str] = Header(None, alias="Authorization"),
) -> str:
    """Extract and validate user ID from JWT access token."""
    if not authorization:
        raise AuthenticationError("Missing authorization header")

    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise AuthenticationError("Invalid authentication scheme")
    except ValueError:
        raise AuthenticationError("Invalid authorization header format")

    try:
        payload = decode_token(token)
    except ValueError as e:
        raise AuthenticationError(str(e))

    if not verify_token_type(payload, "access"):
        raise AuthenticationError("Invalid token type")

    user_id: str = payload.get("sub")
    if not user_id:
        raise AuthenticationError("Invalid token: missing subject")

    return user_id


async def get_current_user(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db_session),
) -> User:
    """Get current authenticated user."""
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise AuthenticationError("Invalid user identifier in token")
    result = await db.execute(select(User).where(User.id == user_uuid))
    user = result.scalar_one_or_none()

    if not user:
        raise AuthenticationError("User not found")

    if not user.is_active:
        raise AuthorizationError("User account is deactivated")

    return user


async def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """Get current active user (alias for clarity)."""
    return current_user


# =============================================================================
# Optional Authentication (for public endpoints that can benefit from auth)
# =============================================================================

async def get_optional_user(
    authorization: Optional[str] = Header(None, alias="Authorization"),
    db: AsyncSession = Depends(get_db_session),
) -> Optional[User]:
    """Get current user if authenticated, otherwise None."""
    if not authorization:
        return None

    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            return None

        payload = decode_token(token)
        if not verify_token_type(payload, "access"):
            return None

        user_id = payload.get("sub")
        if not user_id:
            return None

        result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
        user = result.scalar_one_or_none()

        if user and user.is_active:
            return user
    except Exception:
        pass

    return None


# =============================================================================
# Pagination Dependencies
# =============================================================================

from pydantic import BaseModel, Field


class PaginationParams(BaseModel):
    """Pagination parameters."""
    page: int = Field(default=1, ge=1, description="Page number")
    page_size: int = Field(default=20, ge=1, le=100, description="Items per page")

    @property
    def offset(self) -> int:
        """Calculate SQL offset."""
        return (self.page - 1) * self.page_size

    @property
    def limit(self) -> int:
        """Alias for page_size for SQL limit."""
        return self.page_size


class PaginatedResponse(BaseModel, Generic[T]):
    """Paginated response wrapper."""
    items: List[T]
    total: int
    page: int
    page_size: int
    total_pages: int

    @classmethod
    def create(cls, items: List[T], total: int, params: PaginationParams) -> "PaginatedResponse[T]":
        total_pages = (total + params.page_size - 1) // params.page_size
        return cls(
            items=items,
            total=total,
            page=params.page,
            page_size=params.page_size,
            total_pages=total_pages,
        )


def get_pagination_params(
    page: int = 1,
    page_size: int = 20,
) -> PaginationParams:
    """Get pagination parameters from query."""
    return PaginationParams(page=page, page_size=page_size)


# =============================================================================
# Rate Limiting (placeholder for future implementation)
# =============================================================================

async def rate_limit_dependency(
    request: Request,
    user_id: str = Depends(get_current_user_id),
):
    """Rate limiting dependency (to be implemented with Redis)."""
    # TODO: Implement rate limiting with Redis
    # For now, just pass
    pass


# Import Request for type hint
from fastapi import Request