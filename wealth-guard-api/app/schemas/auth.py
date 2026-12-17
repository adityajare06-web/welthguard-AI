"""Authentication schemas."""

from typing import Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


class LoginRequest(BaseModel):
    """Login request."""
    email: EmailStr
    password: str = Field(..., min_length=8)


class LoginResponse(BaseModel):
    """Login response."""
    user: dict
    access_token: str
    refresh_token: str


class RegisterRequest(BaseModel):
    """Register request."""
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=100)
    phone: Optional[str] = Field(default=None, max_length=15)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v.strip() == "":
            return None
        # Basic phone validation
        digits = "".join(filter(str.isdigit, v))
        if len(digits) < 10:
            raise ValueError("Invalid phone number")
        return digits


class RegisterResponse(BaseModel):
    """Register response."""
    user: dict
    access_token: str
    refresh_token: str
    message: str


class RefreshTokenRequest(BaseModel):
    """Refresh token request."""
    refresh_token: str


class RefreshTokenResponse(BaseModel):
    """Refresh token response."""
    access_token: str
    refresh_token: str


class ForgotPasswordRequest(BaseModel):
    """Forgot password request."""
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    """Reset password request."""
    email: EmailStr
    token: str
    new_password: str = Field(..., min_length=8, max_length=128)


class MFASetupResponse(BaseModel):
    """MFA setup response."""
    secret: str
    qr_code_uri: str
    backup_codes: list[str]


class MFAVerifyRequest(BaseModel):
    """MFA verify request."""
    code: str = Field(..., min_length=6, max_length=6)
    backup_code: Optional[str] = None


class MFAVerifyResponse(BaseModel):
    """MFA verify response."""
    enabled: bool
    message: str