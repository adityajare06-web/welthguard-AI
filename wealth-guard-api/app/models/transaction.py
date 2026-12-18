"""Transaction and account models."""

import enum
from datetime import datetime, timezone
from typing import Optional, List
from decimal import Decimal
from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    UniqueConstraint,
    Text,
    JSON,
    Numeric,
    Date,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid as UUID
import uuid

from app.core.database import Base, BaseModelMixin


class TransactionType(str, enum.Enum):
    """Transaction types."""
    INCOME = "income"
    EXPENSE = "expense"
    TRANSFER = "transfer"
    INVESTMENT = "investment"
    RETURN = "return"
    FEE = "fee"
    TAX = "tax"
    REFUND = "refund"


class TransactionCategory(str, enum.Enum):
    """Transaction categories."""
    # Income
    SALARY = "salary"
    FREELANCE = "freelance"
    BUSINESS = "business"
    DIVIDENDS = "dividends"
    INTEREST = "interest"
    RENTAL_INCOME = "rental_income"
    CAPITAL_GAINS = "capital_gains"
    GIFT = "gift"
    OTHER_INCOME = "other_income"

    # Expenses
    HOUSING = "housing"
    FOOD = "food"
    TRANSPORTATION = "transportation"
    UTILITIES = "utilities"
    HEALTHCARE = "healthcare"
    ENTERTAINMENT = "entertainment"
    SHOPPING = "shopping"
    EDUCATION = "education"
    PERSONAL_CARE = "personal_care"
    INSURANCE = "insurance"
    TAXES = "taxes"
    SUBSCRIPTIONS = "subscriptions"
    TRAVEL = "travel"
    GIFTS_DONATIONS = "gifts_donations"
    OTHER_EXPENSE = "other_expense"

    # Investment
    STOCK_BUY = "stock_buy"
    STOCK_SELL = "stock_sell"
    MF_BUY = "mf_buy"
    MF_SELL = "mf_sell"
    SIP = "sip"
    FD_OPEN = "fd_open"
    FD_CLOSE = "fd_close"
    CRYPTO_BUY = "crypto_buy"
    CRYPTO_SELL = "crypto_sell"
    GOLD_BUY = "gold_buy"
    GOLD_SELL = "gold_sell"


class AccountType(str, enum.Enum):
    """Account types."""
    SAVINGS = "savings"
    CURRENT = "current"
    SALARY = "salary"
    FIXED_DEPOSIT = "fixed_deposit"
    RECURRING_DEPOSIT = "recurring_deposit"
    PPF = "ppf"
    EPF = "epf"
    NPS = "nps"
    DEMAT = "demat"
    TRADING = "trading"
    CRYPTO_WALLET = "crypto_wallet"
    CASH = "cash"
    CREDIT_CARD = "credit_card"
    LOAN = "loan"
    OTHER = "other"


class Account(Base):
    """Financial account model."""

    __tablename__ = "accounts"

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
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[AccountType] = mapped_column(
        Enum(AccountType),
        nullable=False,
    )
    institution: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    account_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    ifsc_code: Mapped[Optional[str]] = mapped_column(String(11), nullable=True)

    # Balance
    balance: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=0, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)

    # Credentials (encrypted)
    encrypted_credentials: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    credentials_iv: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)

    # Sync
    last_synced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sync_enabled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    sync_error: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Metadata
    color: Mapped[Optional[str]] = mapped_column(String(7), nullable=True)  # Hex color
    icon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="accounts")
    transactions: Mapped[List["Transaction"]] = relationship(
        "Transaction",
        back_populates="account",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    # Constraints
    __table_args__ = (
        Index("ix_accounts_user_active", "user_id", "is_active"),
        UniqueConstraint("user_id", "account_number", name="uq_user_account_number"),
    )

    @property
    def account_number_masked(self) -> Optional[str]:
        return self.account_number

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "name": self.name,
            "type": self.type,
            "balance": self.balance,
            "currency": self.currency,
            "institution": self.institution,
            "account_number_masked": self.account_number,
            "ifsc_code": self.ifsc_code,
            "sync_enabled": self.sync_enabled,
            "sync_error": self.sync_error,
            "notes": self.notes,
            "is_active": self.is_active,
            "last_synced_at": self.last_synced_at,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
        }


class Transaction(Base, BaseModelMixin):
    """Financial transaction model."""

    @property
    def notes(self) -> Optional[str]:
        return self.encrypted_notes

    __tablename__ = "transactions"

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
    account_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("accounts.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Transaction Details
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)
    type: Mapped[TransactionType] = mapped_column(
        Enum(TransactionType),
        nullable=False,
        index=True,
    )
    category: Mapped[TransactionCategory] = mapped_column(
        Enum(TransactionCategory),
        nullable=False,
        index=True,
    )
    subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Description & Notes
    description: Mapped[str] = mapped_column(String(500), nullable=False)
    encrypted_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    notes_iv: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)

    # Date
    date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )

    # Tags & Metadata
    tags: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Recurring
    is_recurring: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    recurring_rule: Mapped[Optional[str]] = mapped_column(Text, nullable=True)  # RRULE format
    recurring_parent_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("transactions.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Investment specific
    asset_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("assets.id", ondelete="SET NULL"),
        nullable=True,
    )
    quantity: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 8), nullable=True)
    price_per_unit: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)
    fees: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    taxes: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)

    # Status
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="transactions")
    account: Mapped[Optional["Account"]] = relationship("Account", back_populates="transactions")
    asset: Mapped[Optional["Asset"]] = relationship("Asset", back_populates="transactions")

    # Indexes
    __table_args__ = (
        Index("ix_transactions_user_date", "user_id", "date"),
        Index("ix_transactions_user_category", "user_id", "category"),
        Index("ix_transactions_user_type", "user_id", "type"),
        Index("ix_transactions_account_date", "account_id", "date"),
    )


class Budget(Base):
    """Budget model."""

    __tablename__ = "budgets"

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
    category: Mapped[TransactionCategory] = mapped_column(
        Enum(TransactionCategory),
        nullable=False,
    )
    subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Budget Amount
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)

    # Period
    period: Mapped[str] = mapped_column(String(20), nullable=False)  # monthly, quarterly, yearly
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Alerts
    alert_threshold: Mapped[float] = mapped_column(default=0.8, nullable=False)  # 80%
    alert_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="budgets")

    # Constraints
    __table_args__ = (
        UniqueConstraint("user_id", "category", "subcategory", "period", "start_date", name="uq_user_budget"),
    )