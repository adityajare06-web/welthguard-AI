"""Transaction schemas."""

from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.transaction import (
    TransactionType,
    TransactionCategory,
    AccountType,
)


class TransactionCreate(BaseModel):
    """Create transaction request."""
    account_id: Optional[UUID] = None
    type: TransactionType
    category: TransactionCategory
    amount: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)
    description: str = Field(..., min_length=1, max_length=500)
    date: date
    notes: Optional[str] = None
    tags: Optional[List[str]] = None
    recurring_rule: Optional[str] = None
    asset_id: Optional[UUID] = None
    quantity: Optional[Decimal] = None
    fees: Optional[Decimal] = None
    taxes: Optional[Decimal] = None


class TransactionUpdate(BaseModel):
    """Update transaction request."""
    account_id: Optional[UUID] = None
    type: Optional[TransactionType] = None
    category: Optional[TransactionCategory] = None
    amount: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)
    description: Optional[str] = Field(None, min_length=1, max_length=500)
    date: Optional[date] = None
    notes: Optional[str] = None
    tags: Optional[List[str]] = None
    recurring_rule: Optional[str] = None
    asset_id: Optional[UUID] = None
    quantity: Optional[Decimal] = None
    fees: Optional[Decimal] = None
    taxes: Optional[Decimal] = None


class TransactionResponse(BaseModel):
    """Transaction response."""
    id: UUID
    user_id: UUID
    account_id: UUID
    type: TransactionType
    category: TransactionCategory
    amount: Decimal
    description: str
    date: date
    notes: Optional[str]
    tags: Optional[List[str]]
    recurring_rule: Optional[str]
    asset_id: Optional[UUID]
    quantity: Optional[Decimal]
    fees: Optional[Decimal]
    taxes: Optional[Decimal]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TransactionListResponse(BaseModel):
    """Paginated transaction list response."""
    items: List[TransactionResponse]
    total: int
    page: int
    page_size: int
    total_pages: int


class AccountCreate(BaseModel):
    """Create account request."""
    name: str = Field(..., min_length=1, max_length=100)
    type: AccountType
    initial_balance: Optional[Decimal] = Field(None, ge=0, max_digits=15, decimal_places=2)
    currency: str = Field(default="INR", max_length=3)
    institution: Optional[str] = Field(None, max_length=100)
    account_number_masked: Optional[str] = Field(None, max_length=50)
    ifsc_code: Optional[str] = Field(None, max_length=11)
    sync_enabled: bool = False
    notes: Optional[str] = None


class AccountUpdate(BaseModel):
    """Update account request."""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    type: Optional[AccountType] = None
    balance: Optional[Decimal] = Field(None, max_digits=15, decimal_places=2)
    currency: Optional[str] = Field(None, max_length=3)
    institution: Optional[str] = Field(None, max_length=100)
    account_number_masked: Optional[str] = Field(None, max_length=20)
    is_active: Optional[bool] = None


class AccountResponse(BaseModel):
    """Account response."""
    id: UUID
    user_id: UUID
    name: str
    type: AccountType
    balance: Decimal
    currency: str
    institution: Optional[str]
    account_number_masked: Optional[str]
    ifsc_code: Optional[str] = None
    sync_enabled: bool = False
    sync_error: Optional[str] = None
    notes: Optional[str] = None
    is_active: bool
    last_synced_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class BudgetCreate(BaseModel):
    """Create budget request."""
    category: TransactionCategory
    amount: Decimal = Field(..., gt=0, max_digits=15, decimal_places=2)
    period: str = Field(..., pattern="^(monthly|quarterly|yearly)$")
    alert_threshold: Optional[Decimal] = Field(default=Decimal("0.8"), ge=0, le=1)


class BudgetUpdate(BaseModel):
    """Update budget request."""
    category: Optional[TransactionCategory] = None
    amount: Optional[Decimal] = Field(None, gt=0, max_digits=15, decimal_places=2)
    period: Optional[str] = Field(None, pattern="^(monthly|quarterly|yearly)$")
    alert_threshold: Optional[Decimal] = Field(None, ge=0, le=1)


class BudgetResponse(BaseModel):
    """Budget response."""
    id: UUID
    user_id: UUID
    category: TransactionCategory
    amount: Decimal
    period: str
    alert_threshold: Decimal
    spent_amount: Decimal
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
