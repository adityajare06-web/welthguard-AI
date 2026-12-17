"""Net worth and related asset/liability models."""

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


class PropertyType(str, enum.Enum):
    """Property types."""
    RESIDENTIAL = "residential"
    COMMERCIAL = "commercial"
    LAND = "land"
    INDUSTRIAL = "industrial"
    AGRICULTURAL = "agricultural"
    REIT = "reit"
    FRACTIONAL = "fractional"


class CryptoWalletType(str, enum.Enum):
    """Crypto wallet types."""
    HOT_WALLET = "hot_wallet"
    COLD_WALLET = "cold_wallet"
    EXCHANGE = "exchange"
    HARDWARE = "hardware"
    PAPER = "paper"
    MULTISIG = "multisig"


class DebtType(str, enum.Enum):
    """Debt/liability types."""
    HOME_LOAN = "home_loan"
    PERSONAL_LOAN = "personal_loan"
    CREDIT_CARD = "credit_card"
    EDUCATION_LOAN = "education_loan"
    VEHICLE_LOAN = "vehicle_loan"
    BUSINESS_LOAN = "business_loan"
    GOLD_LOAN = "gold_loan"
    LOAN_AGAINST_PROPERTY = "loan_against_property"
    LOAN_AGAINST_SECURITIES = "loan_against_securities"
    INFORMAL_LOAN = "informal_loan"
    TAX_LIABILITY = "tax_liability"
    OTHER = "other"


class NetWorthSnapshot(Base, BaseModelMixin):
    """Net worth historical snapshots."""

    __tablename__ = "networth_snapshots"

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

    # Totals
    total_assets: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    total_liabilities: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    net_worth: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)

    # Breakdown
    breakdown_json: Mapped[dict] = mapped_column(JSON, nullable=False)
    # Structure:
    # {
    #   "assets": {
    #     "properties": 5000000,
    #     "cash": 100000,
    #     "crypto": 50000,
    #     "investments": 2000000,
    #     "other": 100000
    #   },
    #   "liabilities": {
    #     "home_loan": 3000000,
    #     "personal_loan": 500000,
    #     "credit_card": 100000
    #   }
    # }

    # Change from previous
    change_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)
    change_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)

    # Calculation
    calculated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="networth_snapshots")

    # Constraints
    __table_args__ = (
        Index("ix_networth_snapshots_user_date", "user_id", "calculated_at"),
    )


class Property(Base, BaseModelMixin):
    """Real estate property model."""

    @property
    def property_type(self):
        return self.type

    @property
    def purchase_value(self):
        return self.purchase_price

    @property
    def rental_income(self):
        return self.monthly_rent

    __tablename__ = "properties"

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
    type: Mapped[PropertyType] = mapped_column(
        Enum(PropertyType),
        nullable=False,
    )

    # Location
    address: Mapped[str] = mapped_column(Text, nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)
    pincode: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    latitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 8), nullable=True)
    longitude: Mapped[Optional[Decimal]] = mapped_column(Numeric(11, 8), nullable=True)

    # Valuation
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    purchase_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    current_value: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    valuation_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    valuation_method: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # market, rental_yield, gov_circle_rate

    # Area
    area_sqft: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    area_unit: Mapped[str] = mapped_column(String(10), default="sqft", nullable=False)

    # Rental
    is_rented: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    monthly_rent: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    rental_yield: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 4), nullable=True)  # annual rent / current_value

    # Loan
    has_loan: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    loan_outstanding: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)
    loan_lender: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    loan_interest_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    loan_emi: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    loan_end_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Ownership
    ownership_type: Mapped[str] = mapped_column(String(50), default="sole", nullable=False)  # sole, joint, fractional
    ownership_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=100, nullable=False)
    co_owners: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)

    # Documents
    documents: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)  # [{type, url, verified}]

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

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
    user: Mapped["User"] = relationship("User", back_populates="properties")


class CryptoWallet(Base, BaseModelMixin):
    """Cryptocurrency wallet model."""

    @property
    def wallet_type(self):
        return self.type

    @property
    def encrypted_api_key(self):
        return self.api_key_encrypted

    @property
    def encrypted_api_secret(self):
        return self.api_secret_encrypted

    @property
    def last_synced_at(self):
        return self.balance_updated_at

    __tablename__ = "crypto_wallets"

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
    type: Mapped[CryptoWalletType] = mapped_column(
        Enum(CryptoWalletType),
        nullable=False,
    )

    # Address & Blockchain
    address: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    blockchain: Mapped[str] = mapped_column(String(50), nullable=False)  # ethereum, bitcoin, polygon, solana, etc.
    network: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # mainnet, testnet

    # Keys (encrypted)
    encrypted_private_key: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    private_key_iv: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)
    encrypted_mnemonic: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    mnemonic_iv: Mapped[Optional[str]] = mapped_column(String(32), nullable=True)

    # Balance
    balance: Mapped[Optional[Decimal]] = mapped_column(Numeric(30, 18), nullable=True)
    balance_usd: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)
    balance_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Tokens (for multi-token wallets)
    tokens: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)
    # Structure: [{symbol, contract_address, balance, balance_usd, price_usd}]

    # Exchange specific
    exchange_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    api_key_encrypted: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    api_secret_encrypted: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    api_passphrase_encrypted: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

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
    user: Mapped["User"] = relationship("User", back_populates="crypto_wallets")

    # Constraints
    __table_args__ = (
        UniqueConstraint("user_id", "address", "blockchain", name="uq_user_crypto_wallet"),
    )


class Debt(Base, BaseModelMixin):
    """Debt/liability model."""

    @property
    def debt_type(self):
        return self.type

    @property
    def collateral(self):
        return self.collateral_description

    __tablename__ = "debts"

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
    type: Mapped[DebtType] = mapped_column(
        Enum(DebtType),
        nullable=False,
        index=True,
    )

    # Amounts
    principal_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    outstanding_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)

    # Interest
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)  # Annual %
    interest_type: Mapped[str] = mapped_column(String(20), default="fixed", nullable=False)  # fixed, floating
    compounding_frequency: Mapped[str] = mapped_column(String(20), default="monthly", nullable=False)

    # EMI
    emi_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    emi_date: Mapped[Optional[int]] = mapped_column(nullable=True)  # Day of month
    emi_start_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_emis: Mapped[Optional[int]] = mapped_column(nullable=True)
    emis_paid: Mapped[int] = mapped_column(default=0, nullable=False)

    # Dates
    start_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    next_payment_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Lender
    lender: Mapped[str] = mapped_column(String(255), nullable=False)
    lender_contact: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    loan_account_number: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Collateral
    has_collateral: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    collateral_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    collateral_value: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_closed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    closure_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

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
    user: Mapped["User"] = relationship("User", back_populates="debts")

    # Indexes
    __table_args__ = (
        Index("ix_debts_user_active", "user_id", "is_active"),
        Index("ix_debts_next_payment", "next_payment_date"),
    )