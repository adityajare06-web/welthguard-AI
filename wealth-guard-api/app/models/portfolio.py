"""Portfolio and asset models."""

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


class AssetType(str, enum.Enum):
    """Asset types."""
    STOCK = "stock"
    MUTUAL_FUND = "mutual_fund"
    ETF = "etf"
    BOND = "bond"
    GOVERNMENT_BOND = "government_bond"
    CORPORATE_BOND = "corporate_bond"
    FD = "fd"
    RD = "rd"
    PPF = "ppf"
    EPF = "epf"
    NPS = "nps"
    CRYPTO = "crypto"
    GOLD = "gold"
    SILVER = "silver"
    COMMODITY = "commodity"
    REAL_ESTATE = "real_estate"
    REIT = "reit"
    INVIT = "invit"
    ALTERNATIVE = "alternative"
    CASH = "cash"
    LIQUID_FUND = "liquid_fund"
    MONEY_MARKET = "money_market"


class AssetExchange(str, enum.Enum):
    """Asset exchanges."""
    NSE = "NSE"
    BSE = "BSE"
    NSE_BSE = "NSE_BSE"
    MCX = "MCX"
    NCDEX = "NCDEX"
    INTERNATIONAL = "INTERNATIONAL"
    CRYPTO_EXCHANGE = "CRYPTO_EXCHANGE"
    OTC = "OTC"
    AMFI = "AMFI"
    RBI = "RBI"


class Portfolio(Base, BaseModelMixin):
    """Investment portfolio model."""

    __tablename__ = "portfolios"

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
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Target Allocation (JSON)
    target_allocation: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Benchmark
    benchmark: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # e.g., "NIFTY50"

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
    user: Mapped["User"] = relationship("User", back_populates="portfolios")
    holdings: Mapped[List["Holding"]] = relationship(
        "Holding",
        back_populates="portfolio",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    # Constraints
    __table_args__ = (
        UniqueConstraint("user_id", "name", name="uq_user_portfolio_name"),
        Index("ix_portfolios_user_active", "user_id", "is_active"),
    )


class Asset(Base, BaseModelMixin):
    """Financial asset/instrument model."""

    __tablename__ = "assets"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    symbol: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[AssetType] = mapped_column(
        Enum(AssetType),
        nullable=False,
        index=True,
    )
    exchange: Mapped[Optional[AssetExchange]] = mapped_column(
        Enum(AssetExchange),
        nullable=True,
    )
    isin: Mapped[Optional[str]] = mapped_column(String(12), nullable=True)
    cusip: Mapped[Optional[str]] = mapped_column(String(9), nullable=True)

    # Price
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)
    current_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)
    price_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Fund/Stock Details
    sector: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    industry: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    market_cap: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)

    # Mutual Fund Specific
    fund_category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    fund_subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    expense_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 4), nullable=True)
    aum: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)  # Assets Under Management
    fund_manager: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    inception_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    nav: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 4), nullable=True)
    nav_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Bond/FD Specific
    coupon_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    maturity_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    credit_rating: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    issuer: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Crypto Specific
    blockchain: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    contract_address: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    decimals: Mapped[Optional[int]] = mapped_column(nullable=True)

    # Metadata
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    logo_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_tracked: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)  # Auto price updates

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
    holdings: Mapped[List["Holding"]] = relationship(
        "Holding",
        back_populates="asset",
        cascade="all, delete-orphan",
        lazy="selectin",
    )
    transactions: Mapped[List["Transaction"]] = relationship(
        "Transaction",
        back_populates="asset",
        lazy="selectin",
    )
    prices: Mapped[List["AssetPrice"]] = relationship(
        "AssetPrice",
        back_populates="asset",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    # Indexes
    __table_args__ = (
        Index("ix_assets_symbol_exchange", "symbol", "exchange"),
        Index("ix_assets_type_active", "type", "is_active"),
        # ix_assets_isin is defined by the unique constraint below, do not duplicate
        # ix_assets_cusip is defined by the unique constraint below, do not duplicate
        UniqueConstraint("isin", name="uq_assets_isin"),
        UniqueConstraint("cusip", name="uq_assets_cusip"),
    )


class Holding(Base, BaseModelMixin):
    """Portfolio holding model."""

    __tablename__ = "holdings"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    portfolio_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    asset_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("assets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Quantity & Cost
    quantity: Mapped[Decimal] = mapped_column(Numeric(20, 8), nullable=False)
    avg_buy_price: Mapped[Decimal] = mapped_column(Numeric(15, 4), nullable=False)
    total_invested: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)  # quantity * avg_buy_price

    # Current Value
    current_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)
    current_value: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    price_updated_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Returns
    unrealized_pnl: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    unrealized_pnl_pct: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)
    realized_pnl: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Purchase Info
    purchase_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    platform: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # zerodha, groww, coinbase, etc.

    # Tax
    tax_lots: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)  # For tax lot accounting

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
    portfolio: Mapped["Portfolio"] = relationship("Portfolio", back_populates="holdings")
    asset: Mapped["Asset"] = relationship("Asset", back_populates="holdings")

    # Indexes
    __table_args__ = (
        UniqueConstraint("portfolio_id", "asset_id", name="uq_portfolio_asset"),
        Index("ix_holdings_portfolio_active", "portfolio_id", "is_active"),
    )


class AssetPrice(Base):
    """Historical asset prices."""

    __tablename__ = "asset_prices"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    asset_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("assets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # OHLCV
    open_price: Mapped[Decimal] = mapped_column(Numeric(15, 4), nullable=False)
    high_price: Mapped[Decimal] = mapped_column(Numeric(15, 4), nullable=False)
    low_price: Mapped[Decimal] = mapped_column(Numeric(15, 4), nullable=False)
    close_price: Mapped[Decimal] = mapped_column(Numeric(15, 4), nullable=False)
    volume: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)

    # Date
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    timeframe: Mapped[str] = mapped_column(String(10), default="1d", nullable=False)  # 1m, 5m, 15m, 1h, 1d, 1w, 1M

    # Adjusted
    adjusted_close: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)

    # Source
    source: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # yahoo, nse, coingecko

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Relationships
    asset: Mapped["Asset"] = relationship("Asset", back_populates="prices")

    # Constraints
    __table_args__ = (
        UniqueConstraint("asset_id", "date", "timeframe", name="uq_asset_price_date_tf"),
        Index("ix_asset_prices_asset_date", "asset_id", "date"),
    )


class SectorPerformance(Base):
    """Sector performance snapshots."""

    __tablename__ = "sector_performance"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    sector: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)

    # Performance Data
    performance_json: Mapped[dict] = mapped_column(JSON, nullable=False)  # {1d, 1w, 1m, 3m, 1y, ytd}

    # Top/Bottom stocks
    top_performers: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)
    bottom_performers: Mapped[Optional[List[dict]]] = mapped_column(JSON, nullable=True)

    # Source
    source: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Constraints
    __table_args__ = (
        UniqueConstraint("sector", "date", name="uq_sector_performance_date"),
    )