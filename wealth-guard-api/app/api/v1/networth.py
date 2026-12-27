"""Net Worth API routes."""

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set
from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
from app.models.networth import (
    NetWorthSnapshot,
    Property,
    PropertyType,
    CryptoWallet,
    CryptoWalletType,
    Debt,
    DebtType,
)
from app.schemas.networth import (
    NetWorthSnapshotResponse,
    NetWorthBreakdown,
    PropertyCreate,
    PropertyUpdate,
    PropertyResponse,
    CryptoWalletCreate,
    CryptoWalletUpdate,
    CryptoWalletResponse,
    DebtCreate,
    DebtUpdate,
    DebtResponse,
)
from app.api.v1.deps import get_current_user, PaginationParams, PaginatedResponse
from app.models.user import User

router = APIRouter(prefix="/networth", tags=["Net Worth"])


@router.get("", response_model=PaginatedResponse[NetWorthSnapshotResponse])
async def list_networth_snapshots(
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List net worth snapshots."""
    query = select(NetWorthSnapshot).where(
        NetWorthSnapshot.user_id == current_user.id
    ).order_by(desc(NetWorthSnapshot.calculated_at))

    from sqlalchemy import func
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset(pagination.offset).limit(pagination.limit)
    result = await db.execute(query)
    snapshots = result.scalars().all()

    return PaginatedResponse.create(
        items=[s.to_dict() for s in snapshots],
        total=total,
        params=pagination,
    )


@router.get("/latest", response_model=NetWorthSnapshotResponse)
async def get_latest_networth(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get latest net worth snapshot."""
    result = await db.execute(
        select(NetWorthSnapshot)
        .where(NetWorthSnapshot.user_id == current_user.id)
        .order_by(desc(NetWorthSnapshot.calculated_at))
        .limit(1)
    )
    snapshot = result.scalar_one_or_none()
    if not snapshot:
        raise NotFoundError("No net worth snapshot found")
    return snapshot.to_dict()


@router.get("/breakdown", response_model=NetWorthBreakdown)
async def get_networth_breakdown(
    snapshot_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get detailed net worth breakdown (live calculation by default)."""
    if not snapshot_date:
        return await calculate_networth_breakdown(db, current_user)

    cache_key = f"networth:breakdown:{current_user.id}"
    cached = await cache_get(cache_key)
    if cached is not None:
        return cached

    result = await db.execute(
        select(NetWorthSnapshot)
        .where(NetWorthSnapshot.user_id == current_user.id)
        .order_by(desc(NetWorthSnapshot.calculated_at))
        .limit(1)
    )
    snapshot = result.scalar_one_or_none()
    if not snapshot:
        data = await calculate_networth_breakdown(db, current_user)
        await cache_set(cache_key, data.model_dump(mode="json"), ttl=60)
        return data

    breakdown = snapshot.breakdown_json or {}
    data = NetWorthBreakdown(
        total_assets=snapshot.total_assets,
        total_liabilities=snapshot.total_liabilities,
        net_worth=snapshot.net_worth,
        properties=breakdown.get("properties", []),
        cash=breakdown.get("cash", []),
        crypto=breakdown.get("crypto", []),
        investments=breakdown.get("investments", []),
        other_assets=breakdown.get("other_assets", []),
        debts=breakdown.get("debts", []),
    )
    await cache_set(cache_key, data.model_dump(mode="json"), ttl=60)
    return data


async def calculate_networth_breakdown(db: AsyncSession, current_user: User) -> NetWorthBreakdown:
    """Calculate net worth breakdown from current assets/liabilities."""
    # Properties
    prop_result = await db.execute(
        select(Property).where(Property.user_id == current_user.id)
    )
    properties = prop_result.scalars().all()
    property_value = sum(p.current_value for p in properties)

    # Cash (from accounts)
    from app.models.transaction import Account, AccountType
    cash_result = await db.execute(
        select(Account).where(
            Account.user_id == current_user.id,
            Account.type.in_([AccountType.SAVINGS, AccountType.CURRENT, AccountType.SALARY]),
        )
    )
    cash_accounts = cash_result.scalars().all()
    cash_value = sum(a.balance for a in cash_accounts)

    # Crypto
    crypto_result = await db.execute(
        select(CryptoWallet).where(CryptoWallet.user_id == current_user.id)
    )
    crypto_wallets = crypto_result.scalars().all()
    crypto_value = sum(w.balance for w in crypto_wallets)

    # Investments (portfolio holdings)
    from app.models.portfolio import Portfolio, Holding
    portfolio_result = await db.execute(
        select(Portfolio).where(Portfolio.user_id == current_user.id)
    )
    portfolios = portfolio_result.scalars().all()
    portfolio_ids = [p.id for p in portfolios]

    investment_value = Decimal("0")
    if portfolio_ids:
        holding_result = await db.execute(
            select(Holding).where(Holding.portfolio_id.in_(portfolio_ids))
        )
        holdings = holding_result.scalars().all()
        investment_value = sum(h.current_value or Decimal("0") for h in holdings)

    # Other assets
    other_result = await db.execute(
        select(Account).where(
            Account.user_id == current_user.id,
            Account.type.not_in([AccountType.SAVINGS, AccountType.CURRENT, AccountType.SALARY]),
        )
    )
    other_accounts = other_result.scalars().all()
    other_value = sum(a.balance for a in other_accounts)

    # Debts
    debt_result = await db.execute(
        select(Debt).where(Debt.user_id == current_user.id)
    )
    debts = debt_result.scalars().all()
    debt_value = sum(d.outstanding_amount for d in debts)

    total_assets = property_value + cash_value + crypto_value + investment_value + other_value
    total_liabilities = debt_value
    net_worth = total_assets - total_liabilities

    return NetWorthBreakdown(
        total_assets=total_assets,
        total_liabilities=total_liabilities,
        net_worth=net_worth,
        properties=[{"id": str(p.id), "name": p.name, "type": p.property_type.value, "value": float(p.current_value), "loan": float(p.loan_outstanding or 0), "equity": float(p.current_value - (p.loan_outstanding or 0))} for p in properties],
        cash=[{"id": str(a.id), "name": a.name, "type": a.type.value, "value": float(a.balance)} for a in cash_accounts],
        crypto=[{"id": str(w.id), "name": w.name, "type": w.wallet_type.value, "value": float(w.balance)} for w in crypto_wallets],
        investments=[{"total": float(investment_value)}],
        other_assets=[{"id": str(a.id), "name": a.name, "type": a.type.value, "value": float(a.balance)} for a in other_accounts],
        debts=[{"id": str(d.id), "name": d.name, "type": d.debt_type.value, "outstanding": float(d.outstanding_amount), "interest_rate": float(d.interest_rate or 0)} for d in debts],
    )


@router.post("/snapshot", response_model=NetWorthSnapshotResponse, status_code=status.HTTP_201_CREATED)
async def create_networth_snapshot(
    snapshot_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new net worth snapshot."""
    snapshot_date = snapshot_date or date.today()

    breakdown = await calculate_networth_breakdown(db, current_user)

    # Get previous snapshot for change calculation
    prev_result = await db.execute(
        select(NetWorthSnapshot)
        .where(NetWorthSnapshot.user_id == current_user.id)
        .order_by(desc(NetWorthSnapshot.snapshot_date))
        .limit(1)
    )
    prev_snapshot = prev_result.scalar_one_or_none()

    change_amount = None
    change_percentage = None
    if prev_snapshot:
        change_amount = breakdown.net_worth - prev_snapshot.net_worth
        if prev_snapshot.net_worth != 0:
            change_percentage = (change_amount / abs(prev_snapshot.net_worth)) * 100

    # Serialize breakdown for storage
    breakdown_json = {
        "properties": breakdown.properties,
        "cash": breakdown.cash,
        "crypto": breakdown.crypto,
        "investments": breakdown.investments,
        "other_assets": breakdown.other_assets,
        "debts": breakdown.debts,
    }

    snapshot = NetWorthSnapshot(
        user_id=current_user.id,
        snapshot_date=snapshot_date,
        total_assets=breakdown.total_assets,
        total_liabilities=breakdown.total_liabilities,
        net_worth=breakdown.net_worth,
        breakdown_json=breakdown_json,
        change_amount=change_amount,
        change_percentage=change_percentage,
    )
    db.add(snapshot)
    await db.commit()
    await db.refresh(snapshot)
    return snapshot.to_dict()


# Property endpoints
@router.get("/properties", response_model=List[PropertyResponse])
async def list_properties(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all properties."""
    result = await db.execute(
        select(Property).where(Property.user_id == current_user.id).order_by(Property.name)
    )
    properties = result.scalars().all()
    return [PropertyResponse.model_validate(p) for p in properties]


@router.post("/properties", response_model=PropertyResponse, status_code=status.HTTP_201_CREATED)
async def create_property(
    property_data: PropertyCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Add a property."""
    now = datetime.now(timezone.utc)
    purchase_dt = datetime.combine(property_data.purchase_date, datetime.min.time(), tzinfo=timezone.utc)
    property_obj = Property(
        user_id=current_user.id,
        name=property_data.name,
        type=property_data.property_type,
        address=property_data.address,
        city=property_data.city,
        state=property_data.state,
        country=property_data.country,
        pincode=property_data.pincode,
        purchase_date=purchase_dt,
        purchase_price=property_data.purchase_value,
        current_value=property_data.current_value,
        valuation_date=now,
        ownership_percentage=property_data.ownership_percentage or Decimal("100"),
        monthly_rent=property_data.rental_income,
        loan_outstanding=property_data.loan_outstanding,
        loan_interest_rate=property_data.loan_interest_rate,
        loan_emi=property_data.loan_emi,
        has_loan=bool(property_data.loan_outstanding and property_data.loan_outstanding > 0),
    )
    db.add(property_obj)
    await db.commit()
    await db.refresh(property_obj)
    return PropertyResponse.model_validate(property_obj)


@router.put("/properties/{property_id}", response_model=PropertyResponse)
async def update_property(
    property_id: UUID,
    property_data: PropertyUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a property."""
    property_obj = await db.get(Property, property_id)
    if not property_obj or property_obj.user_id != current_user.id:
        raise NotFoundError("Property not found")

    update_data = property_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(property_obj, field, value)

    await db.commit()
    await db.refresh(property_obj)
    return property_obj.to_dict()


@router.delete("/properties/{property_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_property(
    property_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a property."""
    property_obj = await db.get(Property, property_id)
    if not property_obj or property_obj.user_id != current_user.id:
        raise NotFoundError("Property not found")

    await db.delete(property_obj)
    await db.commit()


# Crypto Wallet endpoints
@router.get("/crypto-wallets", response_model=List[CryptoWalletResponse])
async def list_crypto_wallets(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all crypto wallets."""
    result = await db.execute(
        select(CryptoWallet).where(CryptoWallet.user_id == current_user.id).order_by(CryptoWallet.name)
    )
    wallets = result.scalars().all()
    return [CryptoWalletResponse.model_validate(w) for w in wallets]


@router.post("/crypto-wallets", response_model=CryptoWalletResponse, status_code=status.HTTP_201_CREATED)
async def create_crypto_wallet(
    wallet_data: CryptoWalletCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Add a crypto wallet."""
    wallet = CryptoWallet(
        user_id=current_user.id,
        name=wallet_data.name,
        type=wallet_data.wallet_type,
        address=wallet_data.address,
        blockchain=wallet_data.blockchain,
        balance=wallet_data.balance or Decimal("0"),
        balance_usd=wallet_data.balance_usd or Decimal("0"),
        tokens=[],
        exchange_name=wallet_data.exchange_name,
        api_key_encrypted=wallet_data.encrypted_api_key,
        api_secret_encrypted=wallet_data.encrypted_api_secret,
    )
    db.add(wallet)
    await db.commit()
    await db.refresh(wallet)
    return CryptoWalletResponse.model_validate(wallet)


@router.put("/crypto-wallets/{wallet_id}", response_model=CryptoWalletResponse)
async def update_crypto_wallet(
    wallet_id: UUID,
    wallet_data: CryptoWalletUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a crypto wallet."""
    wallet = await db.get(CryptoWallet, wallet_id)
    if not wallet or wallet.user_id != current_user.id:
        raise NotFoundError("Crypto wallet not found")

    update_data = wallet_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(wallet, field, value)

    await db.commit()
    await db.refresh(wallet)
    return wallet.to_dict()


@router.delete("/crypto-wallets/{wallet_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_crypto_wallet(
    wallet_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a crypto wallet."""
    wallet = await db.get(CryptoWallet, wallet_id)
    if not wallet or wallet.user_id != current_user.id:
        raise NotFoundError("Crypto wallet not found")

    await db.delete(wallet)
    await db.commit()


# Debt endpoints
@router.get("/debts", response_model=List[DebtResponse])
async def list_debts(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all debts."""
    result = await db.execute(
        select(Debt).where(Debt.user_id == current_user.id).order_by(Debt.name)
    )
    debts = result.scalars().all()
    return [DebtResponse.model_validate(d) for d in debts]


@router.post("/debts", response_model=DebtResponse, status_code=status.HTTP_201_CREATED)
async def create_debt(
    debt_data: DebtCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Add a debt."""
    start_dt = datetime.combine(debt_data.start_date, datetime.min.time(), tzinfo=timezone.utc)
    end_dt = datetime.combine(debt_data.end_date, datetime.min.time(), tzinfo=timezone.utc) if debt_data.end_date else None
    debt = Debt(
        user_id=current_user.id,
        name=debt_data.name,
        type=debt_data.debt_type,
        principal_amount=debt_data.principal_amount or debt_data.outstanding_amount,
        outstanding_amount=debt_data.outstanding_amount,
        interest_rate=debt_data.interest_rate if debt_data.interest_rate is not None else Decimal("0"),
        emi_amount=debt_data.emi_amount,
        emi_date=debt_data.emi_date,
        start_date=start_dt,
        end_date=end_dt,
        lender=debt_data.lender or "Bank / Lender",
        collateral_description=debt_data.collateral,
        is_active=True,
    )
    db.add(debt)
    await db.commit()
    await db.refresh(debt)
    return DebtResponse.model_validate(debt)


@router.put("/debts/{debt_id}", response_model=DebtResponse)
async def update_debt(
    debt_id: UUID,
    debt_data: DebtUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a debt."""
    debt = await db.get(Debt, debt_id)
    if not debt or debt.user_id != current_user.id:
        raise NotFoundError("Debt not found")

    update_data = debt_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(debt, field, value)

    await db.commit()
    await db.refresh(debt)
    return debt.to_dict()


@router.delete("/debts/{debt_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_debt(
    debt_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a debt."""
    debt = await db.get(Debt, debt_id)
    if not debt or debt.user_id != current_user.id:
        raise NotFoundError("Debt not found")

    await db.delete(debt)
    await db.commit()


@router.post("/debts/{debt_id}/payment", response_model=DebtResponse)
async def make_debt_payment(
    debt_id: UUID,
    amount: Decimal = Query(..., gt=0),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Make a payment towards debt."""
    debt = await db.get(Debt, debt_id)
    if not debt or debt.user_id != current_user.id:
        raise NotFoundError("Debt not found")

    if amount > debt.outstanding_amount:
        raise ValidationError("Payment amount exceeds outstanding balance")

    debt.outstanding_amount -= amount
    if debt.outstanding_amount <= 0:
        debt.outstanding_amount = Decimal("0")
        debt.is_active = False

    await db.commit()
    await db.refresh(debt)
    return debt.to_dict()