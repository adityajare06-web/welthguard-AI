"""Security, audit, and compliance models."""

import enum
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Text,
    JSON,
    Integer,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid as UUID
import uuid

from app.core.database import Base, BaseModelMixin
from app.models.user import UserDevice as TrustedDevice


class AuditAction(str, enum.Enum):
    """Audit log actions."""
    # Auth
    LOGIN = "login"
    LOGOUT = "logout"
    LOGIN_FAILED = "login_failed"
    MFA_SETUP = "mfa_setup"
    MFA_VERIFY = "mfa_verify"
    MFA_DISABLED = "mfa_disabled"
    PASSWORD_CHANGE = "password_change"
    PASSWORD_RESET_REQUEST = "password_reset_request"
    PASSWORD_RESET = "password_reset"
    DEVICE_REGISTERED = "device_registered"
    DEVICE_REVOKED = "device_revoked"
    SESSION_REVOKED = "session_revoked"

    # User
    PROFILE_UPDATE = "profile_update"
    KYC_SUBMITTED = "kyc_submitted"
    KYC_VERIFIED = "kyc_verified"
    KYC_REJECTED = "kyc_rejected"

    # Transactions
    TRANSACTION_CREATE = "transaction_create"
    TRANSACTION_UPDATE = "transaction_update"
    TRANSACTION_DELETE = "transaction_delete"
    TRANSACTION_IMPORT = "transaction_import"
    TRANSACTION_EXPORT = "transaction_export"

    # Portfolio
    PORTFOLIO_CREATE = "portfolio_create"
    PORTFOLIO_UPDATE = "portfolio_update"
    PORTFOLIO_DELETE = "portfolio_delete"
    HOLDING_BUY = "holding_buy"
    HOLDING_SELL = "holding_sell"
    REBALANCE = "rebalance"

    # Net Worth
    PROPERTY_ADD = "property_add"
    PROPERTY_UPDATE = "property_update"
    PROPERTY_DELETE = "property_delete"
    CRYPTO_WALLET_ADD = "crypto_wallet_add"
    CRYPTO_WALLET_UPDATE = "crypto_wallet_update"
    DEBT_ADD = "debt_add"
    DEBT_UPDATE = "debt_update"
    DEBT_PAYMENT = "debt_payment"
    NETWORTH_CALCULATE = "networth_calculate"
    NETWORTH_EXPORT = "networth_export"

    # Investments
    INVESTMENT_GOAL_CREATE = "investment_goal_create"
    INVESTMENT_GOAL_UPDATE = "investment_goal_update"
    SIP_START = "sip_start"
    SIP_STOP = "sip_stop"
    FD_OPEN = "fd_open"
    FD_CLOSE = "fd_close"

    # Security
    BACKUP_CREATE = "backup_create"
    BACKUP_RESTORE = "backup_restore"
    DATA_EXPORT = "data_export"
    DATA_DELETE_REQUEST = "data_delete_request"
    ENCRYPTION_KEY_ROTATE = "encryption_key_rotate"

    # Chat
    CHAT_SESSION_CREATE = "chat_session_create"
    CHAT_MESSAGE_SEND = "chat_message_send"
    CHAT_SESSION_DELETE = "chat_session_delete"

    # Admin
    USER_SUSPEND = "user_suspend"
    USER_ACTIVATE = "user_activate"
    USER_DELETE = "user_delete"
    SYSTEM_CONFIG_CHANGE = "system_config_change"


class AuditResourceType(str, enum.Enum):
    """Resource types for audit logs."""
    USER = "user"
    ACCOUNT = "account"
    TRANSACTION = "transaction"
    PORTFOLIO = "portfolio"
    HOLDING = "holding"
    ASSET = "asset"
    NETWORTH = "networth"
    PROPERTY = "property"
    CRYPTO_WALLET = "crypto_wallet"
    DEBT = "debt"
    INVESTMENT_GOAL = "investment_goal"
    BUDGET = "budget"
    CHAT_SESSION = "chat_session"
    CHAT_MESSAGE = "chat_message"
    DEVICE = "device"
    SESSION = "session"
    MFA_METHOD = "mfa_method"
    ENCRYPTION_KEY = "encryption_key"
    BACKUP = "backup"
    SYSTEM = "system"


class AlertSeverity(str, enum.Enum):
    """Security alert severity."""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class AlertType(str, enum.Enum):
    """Security alert types."""
    SUSPICIOUS_LOGIN = "suspicious_login"
    NEW_DEVICE = "new_device"
    MULTIPLE_FAILED_LOGINS = "multiple_failed_logins"
    UNUSUAL_LOCATION = "unusual_location"
    UNUSUAL_TRANSACTION = "unusual_transaction"
    LARGE_TRANSACTION = "large_transaction"
    PORTFOLIO_CHANGE = "portfolio_change"
    PASSWORD_CHANGED = "password_changed"
    MFA_DISABLED = "mfa_disabled"
    DEVICE_REVOKED = "device_revoked"
    SESSION_HIJACK_ATTEMPT = "session_hijack_attempt"
    BRUTE_FORCE_ATTACK = "brute_force_attack"
    DATA_EXPORT_ANOMALY = "data_export_anomaly"
    ENCRYPTION_KEY_COMPROMISE = "encryption_key_compromise"
    BACKUP_CREATED = "backup_created"
    BACKUP_RESTORED = "backup_restored"


class AuditLog(Base, BaseModelMixin):
    """Audit log for all user actions."""

    __tablename__ = "audit_logs"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Action
    action: Mapped[AuditAction] = mapped_column(
        Enum(AuditAction),
        nullable=False,
        index=True,
    )
    resource_type: Mapped[AuditResourceType] = mapped_column(
        Enum(AuditResourceType),
        nullable=False,
        index=True,
    )
    resource_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )

    # Request Context
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    device_fingerprint: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    request_id: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    # Details
    details_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    # Structure varies by action:
    # {
    #   "old_values": {...},
    #   "new_values": {...},
    #   "changed_fields": [...],
    #   "metadata": {...}
    # }

    # Risk Assessment
    risk_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)  # 0-100
    risk_factors: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Status
    is_suspicious: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reviewed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    reviewed_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    # Relationships
    user: Mapped[Optional["User"]] = relationship("User", back_populates="audit_logs", foreign_keys=[user_id])

    # Indexes
    __table_args__ = (
        Index("ix_audit_logs_user_action", "user_id", "action"),
        Index("ix_audit_logs_resource", "resource_type", "resource_id"),
        Index("ix_audit_logs_created_risk", "created_at", "risk_score"),
        Index("ix_audit_logs_suspicious", "is_suspicious", "reviewed"),
    )


class SecurityAlert(Base, BaseModelMixin):
    """Security alerts for suspicious activities."""

    __tablename__ = "security_alerts"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Alert Details
    type: Mapped[AlertType] = mapped_column(
        Enum(AlertType),
        nullable=False,
        index=True,
    )
    severity: Mapped[AlertSeverity] = mapped_column(
        Enum(AlertSeverity),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    # Context
    details_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)
    # Structure:
    # {
    #   "ip_address": "...",
    #   "location": "...",
    #   "device_fingerprint": "...",
    #   "related_resource_type": "...",
    #   "related_resource_id": "...",
    #   "threshold_exceeded": {...}
    # }

    # Resolution
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    resolved_by: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    auto_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Notification
    notification_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    notification_channels: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)  # email, push, sms, in_app

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="security_alerts", foreign_keys=[user_id])

    # Indexes
    __table_args__ = (
        Index("ix_security_alerts_user_severity", "user_id", "severity"),
        Index("ix_security_alerts_user_resolved", "user_id", "is_resolved"),
        Index("ix_security_alerts_type_created", "type", "created_at"),
    )


class DataExportRequest(Base):
    """User data export requests (GDPR/PDPB compliance)."""

    __tablename__ = "data_export_requests"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Request Details
    format: Mapped[str] = mapped_column(String(20), default="json", nullable=False)  # json, csv, pdf
    include_categories: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    date_from: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    date_to: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Status
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False, index=True)  # pending, processing, completed, failed
    file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Error
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class DataDeletionRequest(Base):
    """User data deletion requests (Right to be Forgotten)."""

    __tablename__ = "data_deletion_requests"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Request Details
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    confirm_email_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    confirmed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Status
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False, index=True)  # pending, confirmed, processing, completed, cancelled
    deletion_scope: Mapped[str] = mapped_column(String(50), default="all", nullable=False)  # all, transactions, portfolio, chat, etc.

    # Completion
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    items_deleted: Mapped[Optional[Dict[str, int]]] = mapped_column(JSON, nullable=True)

    # Timestamps
    requested_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class BackupRecord(Base):
    """Encrypted backup records."""

    __tablename__ = "backup_records"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Backup Details
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    type: Mapped[str] = mapped_column(String(50), nullable=False)  # full, incremental, manual, automatic

    # Storage
    storage_path: Mapped[str] = mapped_column(String(500), nullable=False)  # S3 path or local path
    storage_provider: Mapped[str] = mapped_column(String(50), default="local", nullable=False)  # local, s3, gcs, azure
    file_size_bytes: Mapped[int] = mapped_column(nullable=False)
    checksum: Mapped[str] = mapped_column(String(64), nullable=False)  # SHA256

    # Encryption
    encryption_algorithm: Mapped[str] = mapped_column(String(20), default="AES-256-GCM", nullable=False)
    encryption_key_id: Mapped[str] = mapped_column(String(64), nullable=False)
    encrypted_dek: Mapped[str] = mapped_column(Text, nullable=False)  # Data Encryption Key encrypted with KEK

    # Content Metadata
    tables_included: Mapped[List[str]] = mapped_column(JSON, nullable=False)
    record_counts: Mapped[Dict[str, int]] = mapped_column(JSON, nullable=False)
    date_from: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    date_to: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Status
    status: Mapped[str] = mapped_column(String(20), default="completed", nullable=False)  # completed, failed, corrupted
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    verified_checksum: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class ApiKeyStatus(str, enum.Enum):
    """API key status."""
    ACTIVE = "active"
    REVOKED = "revoked"
    EXPIRED = "expired"


class ApiKey(Base, BaseModelMixin):
    """API keys for external integrations."""

    __tablename__ = "api_keys"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Key Details
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    key_hash: Mapped[str] = mapped_column(String(64), nullable=False, index=True)  # SHA256 of the key
    key_prefix: Mapped[str] = mapped_column(String(16), nullable=False)  # First 16 chars for identification

    # Permissions
    scopes: Mapped[List[str]] = mapped_column(JSON, nullable=False)  # ["read:portfolio", "write:transactions", ...]
    rate_limit: Mapped[int] = mapped_column(default=1000, nullable=False)  # requests per hour

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Metadata
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    allowed_ips: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    revoked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)