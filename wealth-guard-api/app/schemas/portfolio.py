"""Portfolio schemas."""

from datetime import datetime
from decimal import Decimal
from typing import Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.portfolio import AssetType, AssetExchange


class PortfolioCreate(BaseModel):
    """Create portfolio request."""
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    target_allocation: Optional[Dict[str, Decimal]] = None
    benchmark: Optional[str] = Field(None, max_length=20)


class PortfolioUpdate(BaseModel):
    """Update portfolio request."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, max_length=500)
    target_allocation: Optional[Dict[str, Decimal]] = None
    benchmark: Optional[str] = Field(None, max_length=20)


class PortfolioResponse(BaseModel):
    """Portfolio response."""
    id: UUID
    user_id: UUID
    name: str
    description: Optional[str]
    target_allocation: Dict[str, Decimal]
    benchmark: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class PortfolioDetailResponse(PortfolioResponse):
    """Portfolio detail response with holdings."""
    holdings: List[dict] = []


class AssetCreate(BaseModel):
    """Create asset request."""
    symbol: str = Field(..., min_length=1, max_length=20)
    name: str = Field(..., min_length=1, max_length=200)
    type: AssetType
    exchange: AssetExchange
    isin: Optional[str] = Field(None, max_length=12)
    currency: str = Field(default="INR", max_length=3)

    # Fund specific
    expense_ratio: Optional[Decimal] = None
    aum: Optional[Decimal] = None
    nav: Optional[Decimal] = None

    # Bond specific
    coupon_rate: Optional[Decimal] = None
    maturity_date: Optional[date] = None
    credit_rating: Optional[str] = Field(None, max_length=10)

    # Crypto specific
    blockchain: Optional[str] = Field(None, max_length=50)
    contract_address: Optional[str] = Field(None, max_length=100)


class AssetResponse(BaseModel):
    """Asset response."""
    id: UUID
    symbol: str
    name: str
    type: AssetType
    exchange: AssetExchange
    isin: Optional[str]
    currency: str
    current_price: Optional[Decimal]
    price_updated_at: Optional[datetime]
    expense_ratio: Optional[Decimal]
    aum: Optional[Decimal]
    nav: Optional[Decimal]
    coupon_rate: Optional[Decimal]
    maturity_date: Optional[date]
    credit_rating: Optional[str]
    blockchain: Optional[str]
    contract_address: Optional[str]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class HoldingCreate(BaseModel):
    """Create holding request."""
    asset_id: Optional[UUID] = None
    asset_symbol: Optional[str] = Field(None, min_length=1, max_length=20)
    asset_name: Optional[str] = Field(None, min_length=1, max_length=200)
    asset_type: Optional[AssetType] = AssetType.STOCK
    platform: Optional[str] = Field(default="manual", max_length=100)
    quantity: Decimal = Field(..., gt=0, max_digits=20, decimal_places=8)
    avg_buy_price: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)


class HoldingUpdate(BaseModel):
    """Update holding request."""
    quantity: Optional[Decimal] = Field(None, gt=0, max_digits=20, decimal_places=8)
    avg_buy_price: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)


class HoldingResponse(BaseModel):
    """Holding response."""
    id: UUID
    portfolio_id: UUID
    asset_id: UUID
    asset_symbol: Optional[str] = None
    asset_name: Optional[str] = None
    asset_type: Optional[AssetType] = None
    quantity: Decimal
    avg_buy_price: Decimal
    total_invested: Decimal
    current_value: Optional[Decimal]
    unrealized_pnl: Optional[Decimal]
    unrealized_pnl_pct: Optional[Decimal]
    tax_lots: Optional[List[dict]] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Import date
from datetime import date