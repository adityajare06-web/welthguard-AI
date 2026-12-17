"""Security utilities: encryption, JWT, password hashing, MFA."""

import os
import secrets
import hashlib
import base64
from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple, Dict, Any

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
from jose import jwt, JWTError
from passlib.context import CryptContext
import pyotp

from app.core.config import settings


# Password hashing
pwd_context = CryptContext(schemes=["argon2"], deprecated="auto")


# =============================================================================
# Encryption Utilities (Field-level encryption with AES-256-GCM)
# =============================================================================

class FieldEncryption:
    """Field-level encryption using AES-256-GCM with envelope encryption."""

    def __init__(self, master_key: Optional[bytes] = None):
        self.master_key = master_key or self._derive_master_key()
        self._dek_cache: Dict[str, bytes] = {}

    def _derive_master_key(self) -> bytes:
        """Derive master key from settings."""
        key_material = settings.ENCRYPTION_KEY.encode()
        # Use PBKDF2 to derive a 32-byte key
        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=b"wealth-guard-salt",  # In production, use a random salt stored securely
            iterations=100000,
        )
        return kdf.derive(key_material)

    def _generate_dek(self) -> bytes:
        """Generate a new Data Encryption Key."""
        return secrets.token_bytes(32)

    def _encrypt_dek(self, dek: bytes) -> bytes:
        """Encrypt DEK with master key (envelope encryption)."""
        aesgcm = AESGCM(self.master_key)
        nonce = secrets.token_bytes(12)
        encrypted = aesgcm.encrypt(nonce, dek, None)
        return nonce + encrypted

    def _decrypt_dek(self, encrypted_dek: bytes) -> bytes:
        """Decrypt DEK with master key."""
        aesgcm = AESGCM(self.master_key)
        nonce = encrypted_dek[:12]
        ciphertext = encrypted_dek[12:]
        return aesgcm.decrypt(nonce, ciphertext, None)

    def get_or_create_dek(self, user_id: str) -> bytes:
        """Get or create DEK for a user."""
        if user_id not in self._dek_cache:
            # In production, fetch encrypted DEK from database and decrypt
            # For now, generate new (would be stored encrypted in DB)
            dek = self._generate_dek()
            self._dek_cache[user_id] = dek
        return self._dek_cache[user_id]

    def encrypt(self, plaintext: str, user_id: str) -> str:
        """Encrypt plaintext for a user."""
        if not plaintext:
            return ""

        dek = self.get_or_create_dek(user_id)
        aesgcm = AESGCM(dek)
        nonce = secrets.token_bytes(12)
        ciphertext = aesgcm.encrypt(nonce, plaintext.encode(), None)
        # Format: nonce + ciphertext (base64 encoded)
        encrypted_data = nonce + ciphertext
        return base64.b64encode(encrypted_data).decode()

    def decrypt(self, encrypted_b64: str, user_id: str) -> str:
        """Decrypt ciphertext for a user."""
        if not encrypted_b64:
            return ""

        dek = self.get_or_create_dek(user_id)
        aesgcm = AESGCM(dek)
        encrypted_data = base64.b64decode(encrypted_b64)
        nonce = encrypted_data[:12]
        ciphertext = encrypted_data[12:]
        plaintext = aesgcm.decrypt(nonce, ciphertext, None)
        return plaintext.decode()

    def rotate_key(self, user_id: str) -> Tuple[bytes, bytes]:
        """Rotate encryption key for a user (returns old and new DEK)."""
        old_dek = self._dek_cache.get(user_id, self._generate_dek())
        new_dek = self._generate_dek()
        self._dek_cache[user_id] = new_dek
        return old_dek, new_dek


# Global encryption instance
field_encryption = FieldEncryption()


# =============================================================================
# Password Utilities
# =============================================================================

def hash_password(password: str) -> str:
    """Hash a password using Argon2."""
    return pwd_context.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


# =============================================================================
# JWT Utilities
# =============================================================================

def create_access_token(
    subject: str,
    expires_delta: Optional[timedelta] = None,
    additional_claims: Optional[Dict[str, Any]] = None,
) -> str:
    """Create a JWT access token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    claims = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "access",
    }
    if additional_claims:
        claims.update(additional_claims)

    return jwt.encode(claims, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(
    subject: str,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create a JWT refresh token."""
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(
            days=settings.REFRESH_TOKEN_EXPIRE_DAYS
        )

    claims = {
        "sub": str(subject),
        "exp": expire,
        "iat": datetime.now(timezone.utc),
        "type": "refresh",
        "jti": secrets.token_urlsafe(32),  # Unique token ID for rotation
    }

    return jwt.encode(claims, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_token(token: str) -> Dict[str, Any]:
    """Decode and validate a JWT token."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
        return payload
    except JWTError as e:
        raise ValueError(f"Invalid token: {str(e)}")


def verify_token_type(payload: Dict[str, Any], expected_type: str) -> bool:
    """Verify token type matches expected type."""
    return payload.get("type") == expected_type


# =============================================================================
# MFA Utilities
# =============================================================================

def generate_mfa_secret() -> str:
    """Generate a new TOTP secret."""
    return pyotp.random_base32()


def get_totp_uri(secret: str, email: str) -> str:
    """Get TOTP URI for QR code."""
    return pyotp.totp.TOTP(secret).provisioning_uri(
        name=email,
        issuer_name=settings.MFA_ISSUER,
    )


def verify_totp(secret: str, token: str, valid_window: int = 1) -> bool:
    """Verify a TOTP token."""
    totp = pyotp.TOTP(secret)
    return totp.verify(token, valid_window=valid_window)


def generate_backup_codes(count: int = 10) -> list[str]:
    """Generate backup codes for MFA."""
    return [secrets.token_hex(4).upper() for _ in range(count)]


def hash_backup_code(code: str) -> str:
    """Hash a backup code for storage."""
    return hashlib.sha256(code.encode()).hexdigest()


def verify_backup_code(code: str, hashed: str) -> bool:
    """Verify a backup code against its hash."""
    return hash_backup_code(code) == hashed


# =============================================================================
# Token Utilities
# =============================================================================

def generate_secure_token(length: int = 32) -> str:
    """Generate a cryptographically secure random token."""
    return secrets.token_urlsafe(length)


def hash_token(token: str) -> str:
    """Hash a token for storage (e.g., refresh tokens)."""
    return hashlib.sha256(token.encode()).hexdigest()


# =============================================================================
# Device Fingerprinting
# =============================================================================

def generate_device_fingerprint(user_agent: str, ip: str) -> str:
    """Generate a device fingerprint from user agent and IP."""
    data = f"{user_agent}:{ip}".encode()
    return hashlib.sha256(data).hexdigest()[:16]


# =============================================================================
# Security Headers
# =============================================================================

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "X-XSS-Protection": "1; mode=block",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Content-Security-Policy": (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data: https:; "
        "connect-src 'self' wss: https:; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "form-action 'self'"
    ),
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=()",
}