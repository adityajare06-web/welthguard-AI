"""Investment goals and advisory models."""

import enum
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from decimal import Decimal
from sqlalchemy import (
    String,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Text,
    JSON,
    Numeric,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy import Uuid as UUID
import uuid

from app.core.database import Base, BaseModelMixin


class GoalType(str, enum.Enum):
    """Investment goal types."""
    RETIREMENT = "retirement"
    CHILD_EDUCATION = "child_education"
    CHILD_MARRIAGE = "child_marriage"
    HOUSE_PURCHASE = "house_purchase"
    CAR_PURCHASE = "car_purchase"
    VACATION = "vacation"
    EMERGENCY_FUND = "emergency_fund"
    WEALTH_CREATION = "wealth_creation"
    TAX_SAVING = "tax_saving"
    CUSTOM = "custom"


class GoalStatus(str, enum.Enum):
    """Investment goal status."""
    PLANNING = "planning"
    ACTIVE = "active"
    ON_TRACK = "on_track"
    BEHIND = "behind"
    AHEAD = "ahead"
    COMPLETED = "completed"
    PAUSED = "paused"
    CANCELLED = "cancelled"


class InvestmentFrequency(str, enum.Enum):
    """Investment frequency."""
    ONE_TIME = "one_time"
    WEEKLY = "weekly"
    FORTNIGHTLY = "fortnightly"
    MONTHLY = "monthly"
    QUARTERLY = "quarterly"
    HALF_YEARLY = "half_yearly"
    YEARLY = "yearly"


class RecommendationType(str, enum.Enum):
    """Investment recommendation types."""
    FD = "fd"
    SIP = "sip"
    STOCK = "stock"
    MF_LUMPSUM = "mf_lumpsum"
    BOND = "bond"
    GOLD = "gold"
    NPS = "nps"
    PPF = "ppf"
    REIT = "reit"


class RecommendationStatus(str, enum.Enum):
    """Recommendation status."""
    ACTIVE = "active"
    EXPIRED = "expired"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    EXECUTED = "executed"


class InvestmentGoal(Base, BaseModelMixin):
    """User investment goal."""

    __tablename__ = "investment_goals"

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
    type: Mapped[GoalType] = mapped_column(
        Enum(GoalType),
        nullable=False,
        index=True,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Target
    target_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)
    target_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)

    # Current Progress
    current_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), default=0, nullable=False)
    invested_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), default=0, nullable=False)
    returns_amount: Mapped[Decimal] = mapped_column(Numeric(20, 2), default=0, nullable=False)

    # Investment Plan
    expected_return_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)  # Annual %
    risk_profile: Mapped[str] = mapped_column(String(20), nullable=False)  # conservative, moderate, aggressive
    investment_frequency: Mapped[InvestmentFrequency] = mapped_column(
        Enum(InvestmentFrequency),
        default=InvestmentFrequency.MONTHLY,
        nullable=False,
    )
    sip_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    lump_sum_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Asset Allocation (Target)
    target_allocation: Mapped[Optional[Dict[str, float]]] = mapped_column(JSON, nullable=True)
    # e.g., {"equity": 60, "debt": 30, "gold": 10}

    # Linked Portfolio
    portfolio_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("portfolios.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Status
    status: Mapped[GoalStatus] = mapped_column(
        Enum(GoalStatus),
        default=GoalStatus.PLANNING,
        nullable=False,
        index=True,
    )
    progress_pct: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=0, nullable=False)
    projected_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)
    shortfall: Mapped[Optional[Decimal]] = mapped_column(Numeric(20, 2), nullable=True)

    # Milestones
    milestones: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    # e.g., [{"date": "2025-12-31", "target_amount": 500000, "achieved": true}]

    # Tax Benefits
    tax_section: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # 80C, 80CCD, etc.
    tax_benefit_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_json: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)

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
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Relationships
    user: Mapped["User"] = relationship("User", back_populates="investment_goals_rel")
    portfolio: Mapped[Optional["Portfolio"]] = relationship("Portfolio", lazy="selectin")
    recommendations: Mapped[List["InvestmentRecommendation"]] = relationship(
        "InvestmentRecommendation",
        back_populates="goal",
        cascade="all, delete-orphan",
        lazy="selectin",
    )

    # Indexes
    __table_args__ = (
        Index("ix_investment_goals_user_status", "user_id", "status"),
        Index("ix_investment_goals_user_target_date", "user_id", "target_date"),
    )


class InvestmentRecommendation(Base):
    """AI-generated investment recommendations."""

    __tablename__ = "investment_recommendations"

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
    goal_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("investment_goals.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    # Recommendation Details
    type: Mapped[RecommendationType] = mapped_column(
        Enum(RecommendationType),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # Asset Details
    asset_symbol: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    asset_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    asset_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Financial Details
    recommended_amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="INR", nullable=False)
    current_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)
    expected_return: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)  # Annual %
    risk_level: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # low, medium, high

    # FD Specific
    bank_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    fd_tenure_days: Mapped[Optional[int]] = mapped_column(nullable=True)
    fd_interest_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    fd_compounding: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # SIP Specific
    sip_frequency: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    sip_date: Mapped[Optional[int]] = mapped_column(nullable=True)
    fund_category: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Stock Specific
    target_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    stop_loss: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    time_horizon: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    # Reasoning
    reasoning: Mapped[str] = mapped_column(Text, nullable=False)
    key_factors: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    market_conditions: Mapped[Optional[Dict[str, Any]]] = mapped_column(JSON, nullable=True)

    # Validity
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    status: Mapped[RecommendationStatus] = mapped_column(
        Enum(RecommendationStatus),
        default=RecommendationStatus.ACTIVE,
        nullable=False,
    )

    # Execution
    executed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    executed_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    execution_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 4), nullable=True)
    transaction_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("transactions.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Feedback
    user_rating: Mapped[Optional[int]] = mapped_column(nullable=True)  # 1-5
    user_feedback: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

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
    user: Mapped["User"] = relationship("User", lazy="selectin")
    goal: Mapped[Optional["InvestmentGoal"]] = relationship("InvestmentGoal", back_populates="recommendations")

    # Indexes
    __table_args__ = (
        Index("ix_recommendations_user_status", "user_id", "status"),
        Index("ix_recommendations_user_type", "user_id", "type"),
        Index("ix_recommendations_valid_until", "valid_until"),
    )


class MarketAnalysis(Base):
    """Market condition analysis snapshots."""

    __tablename__ = "market_analysis"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Market Overview
    date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    regime: Mapped[str] = mapped_column(String(20), nullable=False)  # bull, bear, sideways, volatile

    # Indices
    nifty50: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    nifty50_change: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    bank_nifty: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    bank_nifty_change: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    sensex: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    sensex_change: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)

    # Valuation Metrics
    nifty_pe: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    nifty_pb: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    nifty_dividend_yield: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    market_cap_to_gdp: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)

    # Technical Indicators
    nifty_rsi: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    nifty_macd: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 4), nullable=True)
    nifty_sma_50: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    nifty_sma_200: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)

    # Macro Indicators
    repo_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)
    inflation_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)
    gdp_growth: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)
    usd_inr: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 4), nullable=True)
    crude_oil: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2), nullable=True)
    gold_price: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)

    # Sentiment
    fii_flow: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)  # Cr
    dii_flow: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)  # Cr
    vix: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    put_call_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 3), nullable=True)

    # Sector Performance
    sector_performance: Mapped[Optional[Dict[str, Decimal]]] = mapped_column(JSON, nullable=True)

    # AI Analysis
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    outlook: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # positive, negative, neutral
    key_risks: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    opportunities: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    recommended_actions: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Source
    source: Mapped[str] = mapped_column(String(50), default="ai_analysis", nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    # Constraints
    __table_args__ = (
        UniqueConstraint("date", name="uq_market_analysis_date"),
    )


class FDRecommendation(Base):
    """Fixed Deposit recommendations from banks."""

    __tablename__ = "fd_recommendations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Bank Details
    bank_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    bank_code: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # FD Details
    tenure_days: Mapped[int] = mapped_column(nullable=False, index=True)
    tenure_label: Mapped[str] = mapped_column(String(50), nullable=False)  # "1 Year", "2 Years", etc.
    interest_rate: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    senior_citizen_rate: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    compounding_frequency: Mapped[str] = mapped_column(String(20), default="quarterly", nullable=False)

    # Calculated
    effective_annual_yield: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    post_tax_yield_30: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)  # 30% tax bracket
    post_tax_yield_20: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)  # 20% tax bracket
    post_tax_yield_10: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)  # 10% tax bracket

    # Features
    premature_withdrawal: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    penalty: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    auto_renewal: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    loan_against_fd: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    online_opening: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Limits
    min_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    max_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Rating
    bank_rating: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)  # AAA, AA+, etc.
    deposit_insurance: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)  # DICGC

    # Source & Validity
    source: Mapped[str] = mapped_column(String(50), nullable=False)  # bank_website, rbi, aggregator
    source_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    valid_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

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

    # Indexes
    __table_args__ = (
        Index("ix_fd_recommendations_tenure_rate", "tenure_days", "interest_rate"),
        Index("ix_fd_recommendations_active", "is_active", "valid_until"),
    )


class SIPRecommendation(Base):
    """SIP/Mutual Fund recommendations."""

    __tablename__ = "sip_recommendations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Fund Details
    fund_name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    fund_code: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)  # AMFI code
    amc_name: Mapped[str] = mapped_column(String(255), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)  # Large Cap, Mid Cap, etc.
    subcategory: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Performance
    nav: Mapped[Decimal] = mapped_column(Numeric(10, 4), nullable=False)
    nav_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    aum: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)  # Cr

    # Returns
    return_1m: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_3m: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_6m: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_1y: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_3y: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_5y: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    return_since_inception: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)

    # Risk Metrics
    sharpe_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 3), nullable=True)
    sortino_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 3), nullable=True)
    alpha: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    beta: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 3), nullable=True)
    standard_deviation: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 3), nullable=True)
    max_drawdown: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)

    # Fund Details
    expense_ratio: Mapped[Decimal] = mapped_column(Numeric(5, 4), nullable=False)
    exit_load: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    fund_manager: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    manager_tenure_years: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 1), nullable=True)
    inception_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Portfolio
    top_holdings: Mapped[Optional[List[Dict[str, Any]]]] = mapped_column(JSON, nullable=True)
    sector_allocation: Mapped[Optional[Dict[str, Decimal]]] = mapped_column(JSON, nullable=True)
    market_cap_allocation: Mapped[Optional[Dict[str, Decimal]]] = mapped_column(JSON, nullable=True)

    # Ratings
    morningstar_rating: Mapped[Optional[int]] = mapped_column(nullable=True)  # 1-5
    valueresearch_rating: Mapped[Optional[int]] = mapped_column(nullable=True)  # 1-5

    # Suitability
    risk_profile: Mapped[str] = mapped_column(String(20), nullable=False)  # conservative, moderate, aggressive
    min_sip_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=500, nullable=False)
    min_lumpsum_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=5000, nullable=False)

    # AI Score
    ai_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)  # 0-100
    ai_reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Source & Validity
    source: Mapped[str] = mapped_column(String(50), default="amfi", nullable=False)
    last_updated: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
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

    # Indexes
    __table_args__ = (
        Index("ix_sip_recommendations_category_active", "category", "is_active"),
        Index("ix_sip_recommendations_risk_active", "risk_profile", "is_active"),
        Index("ix_sip_recommendations_ai_score", "ai_score"),
    )


class StockRecommendation(Base):
    """Stock recommendations."""

    __tablename__ = "stock_recommendations"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )

    # Stock Details
    symbol: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    exchange: Mapped[str] = mapped_column(String(10), nullable=False)  # NSE, BSE
    isin: Mapped[Optional[str]] = mapped_column(String(12), nullable=True)

    # Current Price
    current_price: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    price_date: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    # Targets
    target_price: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    stop_loss: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    upside_potential: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)  # %
    downside_risk: Mapped[Decimal] = mapped_column(Numeric(6, 2), nullable=False)  # %

    # Time Horizon
    time_horizon: Mapped[str] = mapped_column(String(50), nullable=False)  # short, medium, long
    recommended_action: Mapped[str] = mapped_column(String(20), nullable=False)  # buy, hold, sell

    # Fundamental Analysis
    pe_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2), nullable=True)
    pb_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(8, 2), nullable=True)
    roe: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)  # %
    roce: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)  # %
    debt_to_equity: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    current_ratio: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)
    revenue_growth_3y: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)  # %
    profit_growth_3y: Mapped[Optional[Decimal]] = mapped_column(Numeric(6, 2), nullable=True)  # %

    # Technical Analysis
    rsi: Mapped[Optional[Decimal]] = mapped_column(Numeric(5, 2), nullable=True)
    macd_signal: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # bullish, bearish, neutral
    sma_50: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    sma_200: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)
    volume_trend: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # increasing, decreasing, stable

    # Sector
    sector: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    industry: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Market Cap
    market_cap: Mapped[Decimal] = mapped_column(Numeric(20, 2), nullable=False)  # Cr
    market_cap_category: Mapped[str] = mapped_column(String(20), nullable=False)  # large, mid, small

    # AI Analysis
    ai_score: Mapped[Optional[Decimal]] = mapped_column(Numeric(4, 2), nullable=True)  # 0-100
    ai_reasoning: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    key_strengths: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)
    key_risks: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Analyst Consensus
    analyst_buy: Mapped[Optional[int]] = mapped_column(nullable=True)
    analyst_hold: Mapped[Optional[int]] = mapped_column(nullable=True)
    analyst_sell: Mapped[Optional[int]] = mapped_column(nullable=True)
    consensus_target: Mapped[Optional[Decimal]] = mapped_column(Numeric(15, 2), nullable=True)

    # Validity
    valid_until: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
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

    # Indexes
    __table_args__ = (
        Index("ix_stock_recommendations_sector_active", "sector", "is_active"),
        Index("ix_stock_recommendations_action_active", "recommended_action", "is_active"),
        Index("ix_stock_recommendations_ai_score", "ai_score"),
    )