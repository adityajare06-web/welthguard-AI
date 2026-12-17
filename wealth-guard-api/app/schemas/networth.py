"""Net Worth schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.networth import PropertyType, CryptoWalletType, DebtType


class NetWorthSnapshotResponse(BaseModel):
    """Net worth snapshot response."""
    id: UUID
    user_id: UUID
    snapshot_date: date
    total_assets: Decimal
    total_liabilities: Decimal
    net_worth: Decimal
    breakdown_json: Optional[dict]
    change_amount: Optional[Decimal]
    change_percentage: Optional[Decimal]
    created_at: datetime

    class Config:
        from_attributes = True


class NetWorthBreakdown(BaseModel):
    """Net worth breakdown response."""
    total_assets: Decimal
    total_liabilities: Decimal
    net_worth: Decimal
    properties: List[dict] = []
    cash: List[dict] = []
    crypto: List[dict] = []
    investments: List[dict] = []
    other_assets: List[dict] = []
    debts: List[dict] = []


class PropertyCreate(BaseModel):
    """Create property request."""
    name: str = Field(..., min_length=1, max_length=100)
    property_type: PropertyType
    address: str = Field(default="N/A", max_length=500)
    city: str = Field(default="Mumbai", max_length=100)
    state: str = Field(default="Maharashtra", max_length=100)
    country: str = Field(default="India", max_length=100)
    pincode: str = Field(default="400001", max_length=10)
    purchase_date: date = Field(default_factory=date.today)
    purchase_value: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)
    current_value: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)
    ownership_percentage: Optional[Decimal] = Field(default=Decimal("100"), ge=0, le=100, max_digits=5, decimal_places=2)
    rental_income: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    loan_outstanding: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    loan_interest_rate: Optional[Decimal] = Field(None, ge=0, le=100, max_digits=5, decimal_places=2)
    loan_emi: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    documents: Optional[List[str]] = None


class PropertyUpdate(BaseModel):
    """Update property request."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    property_type: Optional[PropertyType] = None
    address: Optional[str] = Field(None, max_length=500)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=10)
    purchase_date: Optional[date] = None
    purchase_value: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)
    current_value: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)
    ownership_percentage: Optional[Decimal] = Field(None, ge=0, le=100, max_digits=5, decimal_places=2)
    rental_income: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    loan_outstanding: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    loan_interest_rate: Optional[Decimal] = Field(None, ge=0, le=100, max_digits=5, decimal_places=2)
    loan_emi: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    documents: Optional[List[str]] = None


class PropertyResponse(BaseModel):
    """Property response."""
    id: UUID
    user_id: UUID
    name: str
    property_type: PropertyType
    address: str
    city: str
    state: str
    country: str
    pincode: str
    purchase_date: date
    purchase_value: Decimal
    current_value: Decimal
    ownership_percentage: Decimal
    rental_income: Optional[Decimal]
    loan_outstanding: Optional[Decimal]
    loan_interest_rate: Optional[Decimal]
    loan_emi: Optional[Decimal]
    documents: Optional[List[str]]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CryptoWalletCreate(BaseModel):
    """Create crypto wallet request."""
    name: str = Field(..., min_length=1, max_length=100)
    wallet_type: CryptoWalletType = CryptoWalletType.HOT_WALLET
    address: str = Field(default="0x0000000000000000000000000000000000000000", min_length=1, max_length=200)
    blockchain: str = Field(..., max_length=50)
    balance: Optional[Decimal] = Field(default=Decimal("0"), ge=0, max_digits=20, decimal_places=8)
    balance_usd: Optional[Decimal] = Field(default=Decimal("0"), ge=0, max_digits=20, decimal_places=2)
    tokens: Optional[dict] = None
    exchange_name: Optional[str] = Field(None, max_length=100)
    encrypted_api_key: Optional[str] = None
    encrypted_api_secret: Optional[str] = None


class CryptoWalletUpdate(BaseModel):
    """Update crypto wallet request."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    wallet_type: Optional[CryptoWalletType] = None
    address: Optional[str] = Field(None, max_length=200)
    blockchain: Optional[str] = Field(None, max_length=50)
    balance: Optional[Decimal] = Field(None, ge=0, max_digits=20, decimal_places=8)
    tokens: Optional[dict] = None
    exchange_name: Optional[str] = Field(None, max_length=100)
    encrypted_api_key: Optional[str] = None
    encrypted_api_secret: Optional[str] = None


class CryptoWalletResponse(BaseModel):
    """Crypto wallet response."""
    id: UUID
    user_id: UUID
    name: str
    wallet_type: CryptoWalletType
    address: str
    blockchain: str
    balance: Decimal
    balance_usd: Optional[Decimal] = None
    tokens: Optional[dict | list] = None
    exchange_name: Optional[str]
    encrypted_api_key: Optional[str]
    encrypted_api_secret: Optional[str]
    last_synced_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DebtCreate(BaseModel):
    """Create debt request."""
    name: str = Field(..., min_length=1, max_length=100)
    debt_type: DebtType
    principal_amount: Optional[Decimal] = Field(default=None, gt=0, max_digits=15, decimal_places=2)
    outstanding_amount: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)
    interest_rate: Optional[Decimal] = Field(None, ge=0, le=100, max_digits=5, decimal_places=2)
    emi_amount: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    emi_date: Optional[int] = Field(None, ge=1, le=31)
    start_date: date = Field(default_factory=date.today)
    end_date: Optional[date] = None
    lender: Optional[str] = Field(None, max_length=100)
    collateral: Optional[str] = Field(None, max_length=200)


class DebtUpdate(BaseModel):
    """Update debt request."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    debt_type: Optional[DebtType] = None
    principal_amount: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)
    outstanding_amount: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    interest_rate: Optional[Decimal] = Field(None, ge=0, le=100, max_digits=5, decimal_places=2)
    emi_amount: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    emi_date: Optional[int] = Field(None, ge=1, le=31)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    lender: Optional[str] = Field(None, max_length=100)
    collateral: Optional[str] = Field(None, max_length=200)
    is_active: Optional[bool] = None


class DebtResponse(BaseModel):
    """Debt response."""
    id: UUID
    user_id: UUID
    name: str
    debt_type: DebtType
    principal_amount: Decimal
    outstanding_amount: Decimal
    interest_rate: Optional[Decimal]
    emi_amount: Optional[Decimal]
    emi_date: Optional[int]
    start_date: date
    end_date: Optional[date]
    lender: Optional[str]
    collateral: Optional[str]
    is_active: bool
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True