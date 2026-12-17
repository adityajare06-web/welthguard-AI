"""Authentication API routes."""

import uuid
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_secure_token,
    hash_password,
    verify_password,
)
from app.core.exceptions import AuthenticationError, ConflictError, ValidationError, NotFoundError
from app.models.user import User, UserRole, KYCStatus, RiskProfile
from app.api.v1.deps import get_current_user
from app.schemas.auth import (
    LoginRequest,
    LoginResponse,
    RegisterRequest,
    RegisterResponse,
    RefreshTokenRequest,
    RefreshTokenResponse,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    MFASetupResponse,
    MFAVerifyRequest,
    MFAVerifyResponse,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=RegisterResponse, status_code=status.HTTP_201_CREATED)
async def register(
    request: RegisterRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Register a new user."""
    # Check if email already exists
    existing_user = await db.execute(
        select(User).where(User.email == request.email.lower())
    )
    if existing_user.scalar_one_or_none():
        raise ConflictError("Email already registered")

    # Check if phone already exists
    if request.phone:
        existing_phone = await db.execute(
            select(User).where(User.phone == request.phone)
        )
        if existing_phone.scalar_one_or_none():
            raise ConflictError("Phone number already registered")

    # Create new user
    password_hash = hash_password(request.password)
    user = User(
        email=request.email.lower(),
        password_hash=password_hash,
        full_name=request.full_name,
        phone=request.phone,
        role=UserRole.USER,
        kyc_status=KYCStatus.PENDING,
        risk_profile=RiskProfile.MODERATE,
        currency="INR",
        theme="system",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)

    # Generate tokens
    access_token = create_access_token(subject=user.id)
    refresh_token = create_refresh_token(subject=user.id)

    return RegisterResponse(
        user=user.to_dict(exclude={"password_hash"}),
        access_token=access_token,
        refresh_token=refresh_token,
        message="Registration successful",
    )


@router.post("/login", response_model=LoginResponse)
async def login(
    request: LoginRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Authenticate user and return tokens."""
    user = await db.execute(
        select(User).where(User.email == request.email.lower())
    )
    user = user.scalar_one_or_none()

    if not user or not verify_password(request.password, user.password_hash):
        raise AuthenticationError("Invalid email or password")

    if not user.is_active:
        raise AuthenticationError("Account is deactivated")

    # Generate tokens
    access_token = create_access_token(subject=user.id)
    refresh_token = create_refresh_token(subject=user.id)

    return LoginResponse(
        user=user.to_dict(exclude={"password_hash"}),
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/refresh", response_model=RefreshTokenResponse)
async def refresh_token(
    request: RefreshTokenRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Refresh access token using refresh token."""
    try:
        payload = decode_token(request.refresh_token)
        user_id = payload.get("sub")
        if not user_id:
            raise AuthenticationError("Invalid refresh token")
    except Exception:
        raise AuthenticationError("Invalid or expired refresh token")

    # Verify user exists and is active
    try:
        user_uuid = uuid.UUID(user_id)
    except ValueError:
        raise AuthenticationError("Invalid refresh token")
    user = await db.get(User, user_uuid)
    if not user or not user.is_active:
        raise AuthenticationError("User not found or inactive")

    # Generate new tokens
    access_token = create_access_token(subject=user.id)
    new_refresh_token = create_refresh_token(subject=user.id)

    return RefreshTokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
    )


@router.post("/forgot-password")
async def forgot_password(
    request: ForgotPasswordRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Initiate password reset."""
    user = await db.execute(
        select(User).where(User.email == request.email.lower())
    )
    user = user.scalar_one_or_none()

    # Always return success to prevent email enumeration
    if user:
        # In production, send reset email with secure token
        reset_token = generate_secure_token()
        # Store reset_token with expiry in database
        pass

    return {"message": "If the email exists, a password reset link has been sent"}


@router.post("/reset-password")
async def reset_password(
    request: ResetPasswordRequest,
    db: AsyncSession = Depends(get_db_session),
):
    """Reset password with token."""
    # In production, verify token from database
    # For now, accept any valid token format
    user = await db.execute(
        select(User).where(User.email == request.email.lower())
    )
    user = user.scalar_one_or_none()

    if not user:
        raise NotFoundError("User not found")

    user.password_hash = hash_password(request.new_password)
    await db.commit()

    return {"message": "Password reset successful"}


@router.get("/mfa/setup", response_model=MFASetupResponse)
async def setup_mfa(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Setup MFA (TOTP) for current user."""
    from app.core.security import generate_mfa_secret, get_totp_uri

    if current_user.mfa_enabled:
        raise ConflictError("MFA already enabled")

    secret = generate_mfa_secret()
    # Store secret temporarily (in production, encrypt and store)
    totp_uri = get_totp_uri(secret, current_user.email, settings.MFA_ISSUER)

    return MFASetupResponse(
        secret=secret,
        qr_code_uri=totp_uri,
        backup_codes=[generate_secure_token(8) for _ in range(10)],
    )


@router.post("/mfa/verify", response_model=MFAVerifyResponse)
async def verify_mfa(
    request: MFAVerifyRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Verify MFA code and enable MFA."""
    from app.core.security import verify_totp

    # In production, retrieve stored secret
    # For now, mock verification
    if verify_totp(current_user.mfa_secret or "", request.code):
        current_user.mfa_enabled = True
        await db.commit()
        return MFAVerifyResponse(enabled=True, message="MFA enabled successfully")

    raise ValidationError("Invalid MFA code")


@router.post("/mfa/disable")
async def disable_mfa(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Disable MFA for current user."""
    if not current_user.mfa_enabled:
        raise ConflictError("MFA not enabled")

    current_user.mfa_enabled = False
    current_user.mfa_secret = None
    await db.commit()

    return {"message": "MFA disabled successfully"}


@router.post("/logout")
async def logout(
    current_user: User = Depends(get_current_user),
):
    """Logout current user (invalidate refresh token in production)."""
    # In production, add refresh token to blacklist
    return {"message": "Logged out successfully"}


@router.get("/me")
async def get_current_user_info(
    current_user: User = Depends(get_current_user),
):
    """Get current user profile."""
    return current_user.to_dict()