"""Market data models."""

from datetime import datetime
from decimal import Decimal
from typing import Dict, Optional, Any
from uuid import UUID

from sqlalchemy import (
    DECIMAL,
    Integer,
    String,
    DateTime,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MarketAnalysisSnapshot(Base):
    """Snapshot of market analysis data."""
    __tablename__ = "market_analysis_snapshots"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    regime: Mapped[str] = mapped_column(String(50))  # bull, bear, sideways
    outlook: Mapped[str] = mapped_column(String(50))  # positive, neutral, negative

    # Nifty/BankNifty/Sensex
    nifty_pe: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    nifty_pb: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    bank_nifty_pe: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    sensex_pe: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # RSI values
    nifty_rsi: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    bank_nifty_rsi: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    sensex_rsi: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # Moving averages
    nifty_sma_20: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    nifty_sma_50: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    nifty_sma_200: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # VIX
    vix: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # FII/DII
    fii_net: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))
    dii_net: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(15, 2))

    # Put/Call ratio
    put_call_ratio: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # Summary
    summary: Mapped[Optional[str]] = mapped_column(String(500))
    outlook_detail: Mapped[Optional[str]] = mapped_column(String(500))
    risks: Mapped[Optional[str]] = mapped_column(String(1000))  # JSON
    opportunities: Mapped[Optional[str]] = mapped_column(String(1000))  # JSON

    # CRUDE/GOLD
    crude_oil: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    gold_price: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # Inr/USD
    usd_inr: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # Metadata
    source: Mapped[str] = mapped_column(String(100), default="internal")
    data_quality: Mapped[str] = mapped_column(String(50), default="estimated")


class SectorPerformanceSnapshot(Base):
    """Snapshot of sector performance data."""
    __tablename__ = "sector_performance_snapshots"

    id: Mapped[UUID] = mapped_column(primary_key=True)
    timestamp: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())

    sector_name: Mapped[str] = mapped_column(String(100))
    sector_code: Mapped[str] = mapped_column(String(20))  # FINNIFTY, NiftyIT, etc.

    # Performance metrics
    change_pct: Mapped[Decimal] = mapped_column(DECIMAL(8, 2))
    change_amount: Mapped[Decimal] = mapped_column(DECIMAL(15, 2))

    # Technical indicators
    pe_ratio: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    pb_ratio: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    rsi: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    macd: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))
    signal: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(10, 2))

    # Market cap
    market_cap: Mapped[Optional[Decimal]] = mapped_column(DECIMAL(20, 2))

    # Metadata
    source: Mapped[str] = mapped_column(String(100), default="internal")
    data_quality: Mapped[str] = mapped_column(String(50), default="estimated")


# Import Date for typed dicts
from datetime import date