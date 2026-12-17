"""Security API routes."""

from datetime import datetime, timedelta
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
from app.core.security import (
    generate_secure_token,
    hash_token,
    generate_backup_codes,
    hash_backup_code,
)
from app.models.security import (
    AuditLog,
    AuditAction,
    SecurityAlert,
    AlertSeverity,
    AlertType,
    TrustedDevice,
    ApiKey,
)
from app.schemas.security import (
    SecurityStatusResponse,
    AuditLogResponse,
    SecurityAlertResponse,
    TrustedDeviceResponse,
    RevokeSessionRequest,
    CreateBackupResponse,
    DataExportRequest,
    DataExportResponse,
    DataDeletionRequest,
    ApiKeyCreate,
    ApiKeyResponse,
)
from app.api.v1.deps import get_current_user, PaginationParams, PaginatedResponse
from app.models.user import User

router = APIRouter(prefix="/security", tags=["Security"])


@router.get("/status", response_model=SecurityStatusResponse)
async def get_security_status(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get security status for current user."""
    # Check MFA status
    mfa_enabled = current_user.mfa_enabled

    # Check encryption status (always true if ENCRYPTION_KEY is set)
    encryption_enabled = bool(settings.ENCRYPTION_KEY)

    # Get active sessions
    from app.models.user import UserSession
    session_result = await db.execute(
        select(UserSession).where(
            UserSession.user_id == current_user.id,
            UserSession.expires_at > datetime.utcnow(),
        )
    )
    sessions = session_result.scalars().all()

    # Get data exports count
    from app.models.security import DataExportRequest as DataExportRequestModel
    export_result = await db.execute(
        select(DataExportRequestModel).where(DataExportRequestModel.user_id == current_user.id)
    )
    exports = export_result.scalars().all()

    return SecurityStatusResponse(
        mfa_enabled=mfa_enabled,
        encryption_enabled=encryption_enabled,
        active_sessions=len(sessions),
        data_exports_pending=sum(1 for e in exports if e.status == "pending"),
        last_security_audit=None,  # Would query audit logs
        security_score=85,  # Mock score
    )


@router.get("/audit-logs", response_model=PaginatedResponse[AuditLogResponse])
async def list_audit_logs(
    pagination: PaginationParams = Depends(),
    action: Optional[AuditAction] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List audit logs for current user."""
    query = select(AuditLog).where(AuditLog.user_id == current_user.id)

    if action:
        query = query.where(AuditLog.action == action)
    if start_date:
        query = query.where(AuditLog.created_at >= start_date)
    if end_date:
        query = query.where(AuditLog.created_at <= end_date)

    query = query.order_by(desc(AuditLog.created_at))

    from sqlalchemy import func
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset(pagination.offset).limit(pagination.limit)
    result = await db.execute(query)
    logs = result.scalars().all()

    return PaginatedResponse.create(
        items=[log.to_dict() for log in logs],
        total=total,
        params=pagination,
    )


@router.get("/alerts", response_model=PaginatedResponse[SecurityAlertResponse])
async def list_security_alerts(
    pagination: PaginationParams = Depends(),
    severity: Optional[AlertSeverity] = Query(None),
    is_resolved: Optional[bool] = Query(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List security alerts for current user."""
    query = select(SecurityAlert).where(SecurityAlert.user_id == current_user.id)

    if severity:
        query = query.where(SecurityAlert.severity == severity)
    if is_resolved is not None:
        query = query.where(SecurityAlert.is_resolved == is_resolved)

    query = query.order_by(desc(SecurityAlert.created_at))

    from sqlalchemy import func
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset(pagination.offset).limit(pagination.limit)
    result = await db.execute(query)
    alerts = result.scalars().all()

    return PaginatedResponse.create(
        items=[alert.to_dict() for alert in alerts],
        total=total,
        params=pagination,
    )


@router.post("/alerts/{alert_id}/resolve")
async def resolve_alert(
    alert_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Resolve a security alert."""
    alert = await db.get(SecurityAlert, alert_id)
    if not alert or alert.user_id != current_user.id:
        raise NotFoundError("Alert not found")

    alert.is_resolved = True
    alert.resolved_at = datetime.utcnow()
    await db.commit()

    return {"message": "Alert resolved"}


@router.get("/devices", response_model=List[TrustedDeviceResponse])
async def list_trusted_devices(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List trusted devices."""
    result = await db.execute(
        select(TrustedDevice).where(TrustedDevice.user_id == current_user.id).order_by(desc(TrustedDevice.last_used_at))
    )
    devices = result.scalars().all()
    return [d.to_dict() for d in devices]


@router.post("/devices/{device_id}/revoke")
async def revoke_device(
    device_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Revoke a trusted device."""
    device = await db.get(TrustedDevice, device_id)
    if not device or device.user_id != current_user.id:
        raise NotFoundError("Device not found")

    await db.delete(device)
    await db.commit()

    return {"message": "Device revoked"}


@router.post("/sessions/revoke-all")
async def revoke_all_sessions(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Revoke all sessions for current user."""
    from app.models.user import UserSession
    result = await db.execute(
        select(UserSession).where(
            UserSession.user_id == current_user.id,
            UserSession.expires_at > datetime.utcnow(),
        )
    )
    sessions = result.scalars().all()

    for session in sessions:
        await db.delete(session)

    await db.commit()

    return {"message": f"Revoked {len(sessions)} sessions"}


@router.post("/backup", response_model=CreateBackupResponse)
async def create_backup(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create encrypted backup of user data."""
    from app.models.security import BackupRecord

    # Generate backup data (in production, export all user data)
    backup_data = {
        "user_id": str(current_user.id),
        "email": current_user.email,
        "created_at": datetime.utcnow().isoformat(),
        "version": "1.0",
    }

    # Encrypt backup data
    from app.core.security import field_encryption
    encrypted_data = field_encryption.encrypt(str(backup_data), current_user.id)

    # Create backup record
    backup = BackupRecord(
        user_id=current_user.id,
        encrypted_data=encrypted_data,
        checksum=hash_token(encrypted_data),
        encrypted_dek=field_encryption._generate_dek().hex(),
        size_bytes=len(encrypted_data),
        status="completed",
    )
    db.add(backup)
    await db.commit()
    await db.refresh(backup)

    return CreateBackupResponse(
        backup_id=backup.id,
        download_url=f"/api/v1/security/backup/{backup.id}/download",
        expires_at=datetime.utcnow() + timedelta(days=7),
        message="Backup created successfully",
    )


@router.post("/export", response_model=DataExportResponse)
async def request_data_export(
    request: DataExportRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Request data export (GDPR/PDPB)."""
    from app.models.security import DataExportRequest as DataExportRequestModel

    export_request = DataExportRequestModel(
        user_id=current_user.id,
        format=request.format,
        include_deleted=request.include_deleted,
        status="pending",
    )
    db.add(export_request)
    await db.commit()
    await db.refresh(export_request)

    return DataExportResponse(
        request_id=export_request.id,
        status="pending",
        estimated_completion=datetime.utcnow() + timedelta(hours=24),
    )


@router.post("/deletion", response_model=dict)
async def request_data_deletion(
    request: DataDeletionRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Request data deletion (GDPR/PDPB right to be forgotten)."""
    from app.models.security import DataDeletionRequest as DataDeletionRequestModel

    # Verify password
    from app.core.security import verify_password
    if not verify_password(request.password, current_user.password_hash):
        raise ValidationError("Invalid password")

    deletion_request = DataDeletionRequestModel(
        user_id=current_user.id,
        reason=request.reason,
        confirm_deletion=request.confirm_deletion,
        status="pending",
    )
    db.add(deletion_request)
    await db.commit()

    return {
        "message": "Data deletion request submitted. This action is irreversible.",
        "request_id": deletion_request.id,
    }


@router.get("/api-keys", response_model=List[ApiKeyResponse])
async def list_api_keys(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List API keys for current user."""
    result = await db.execute(
        select(ApiKey).where(ApiKey.user_id == current_user.id).order_by(desc(ApiKey.created_at))
    )
    keys = result.scalars().all()
    return [k.to_dict() for k in keys]


@router.post("/api-keys", response_model=ApiKeyResponse, status_code=status.HTTP_201_CREATED)
async def create_api_key(
    request: ApiKeyCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new API key."""
    key = generate_secure_token(32)
    key_hash = hash_token(key)
    key_prefix = key[:8]

    api_key = ApiKey(
        user_id=current_user.id,
        name=request.name,
        key_hash=key_hash,
        key_prefix=key_prefix,
        scopes=request.scopes,
        rate_limit=request.rate_limit or 1000,
        expires_at=request.expires_at,
    )
    db.add(api_key)
    await db.commit()
    await db.refresh(api_key)

    # Return full key only once
    response = api_key.to_dict()
    response["key"] = key
    return response


@router.delete("/api-keys/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_api_key(
    key_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Revoke an API key."""
    api_key = await db.get(ApiKey, key_id)
    if not api_key or api_key.user_id != current_user.id:
        raise NotFoundError("API key not found")

    await db.delete(api_key)
    await db.commit()