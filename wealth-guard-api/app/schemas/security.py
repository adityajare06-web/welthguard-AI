"""Security schemas."""

from datetime import datetime, timedelta
from decimal import Decimal
from typing import List, Optional, Dict
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.security import AuditAction, AlertSeverity, AlertType, ApiKeyStatus


class SecurityStatusResponse(BaseModel):
    """Security status response."""
    mfa_enabled: bool
    encryption_enabled: bool
    active_sessions: int
    data_exports_pending: int
    last_security_audit: Optional[datetime]
    security_score: int


class AuditLogResponse(BaseModel):
    """Audit log response."""
    id: UUID
    user_id: UUID
    action: AuditAction
    resource_type: str
    resource_id: Optional[UUID]
    description: str
    risk_score: int
    is_suspicious: bool
    metadata: Optional[dict]
    created_at: datetime
    resolved_at: Optional[datetime]

    class Config:
        from_attributes = True


class SecurityAlertResponse(BaseModel):
    """Security alert response."""
    id: UUID
    user_id: UUID
    type: AlertType
    severity: AlertSeverity
    title: str
    message: str
    is_resolved: bool
    resolved_at: Optional[datetime]
    action_taken: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class TrustedDeviceResponse(BaseModel):
    """Trusted device response."""
    id: UUID
    user_id: UUID
    device_fingerprint: str
    device_name: Optional[str]
    browser: Optional[str]
    operating_system: Optional[str]
    last_used_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class RevokeSessionRequest(BaseModel):
    """Revoke session request."""
    session_id: str
    reason: Optional[str] = None


class CreateBackupResponse(BaseModel):
    """Create backup response."""
    backup_id: UUID
    download_url: str
    expires_at: datetime
    message: str


class DataExportRequest(BaseModel):
    """Data export request."""
    format: str = Field(default="json", max_length=20)
    include_deleted: bool = False


class DataExportResponse(BaseModel):
    """Data export response."""
    request_id: UUID
    status: str
    estimated_completion: datetime


class DataDeletionRequest(BaseModel):
    """Data deletion request."""
    reason: str = Field(..., min_length=1, max_length=500)
    confirm_deletion: bool


class ApiKeyCreate(BaseModel):
    """API key create request."""
    name: str = Field(..., min_length=1, max_length=100)
    scopes: List[str] = Field(default_factory=list)
    rate_limit: Optional[int] = Field(default=1000)
    expires_at: Optional[datetime] = None


class ApiKeyResponse(BaseModel):
    """API key response."""
    id: UUID
    user_id: UUID
    name: str
    key_prefix: str
    scopes: List[str]
    rate_limit: int
    expires_at: Optional[datetime]
    created_at: datetime
    is_active: bool

    class Config:
        from_attributes = True

    # Include full key only when explicitly requested
    key: Optional[str] = None