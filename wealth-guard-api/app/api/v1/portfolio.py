"""Portfolio API routes."""

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.cache import cache_get, cache_set, cache_delete
from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
from app.services.market_data import get_market_data_service
from app.models.portfolio import (
    Asset,
    AssetType,
    AssetExchange,
    Portfolio,
    Holding,
)
from app.schemas.portfolio import (
    PortfolioCreate,
    PortfolioUpdate,
    PortfolioResponse,
    PortfolioDetailResponse,
    AssetCreate,
    AssetResponse,
    HoldingCreate,
    HoldingUpdate,
    HoldingResponse,
)
from app.api.v1.deps import get_current_user, PaginationParams, PaginatedResponse
from app.models.user import User

router = APIRouter(prefix="/portfolios", tags=["Portfolio"])


@router.get("", response_model=PaginatedResponse[PortfolioResponse])
async def list_portfolios(
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all portfolios for current user."""
    query = select(Portfolio).where(Portfolio.user_id == current_user.id).order_by(Portfolio.created_at)

    from sqlalchemy import func
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    query = query.offset(pagination.offset).limit(pagination.limit)
    result = await db.execute(query)
    portfolios = result.scalars().all()

    return PaginatedResponse.create(
        items=[p.to_dict() for p in portfolios],
        total=total,
        params=pagination,
    )


@router.post("", response_model=PortfolioResponse, status_code=status.HTTP_201_CREATED)
async def create_portfolio(
    portfolio_data: PortfolioCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new portfolio."""
    portfolio = Portfolio(
        user_id=current_user.id,
        name=portfolio_data.name,
        description=portfolio_data.description,
        target_allocation=portfolio_data.target_allocation or {},
        benchmark=portfolio_data.benchmark,
    )
    db.add(portfolio)
    await db.commit()
    await db.refresh(portfolio)
    return portfolio.to_dict()


@router.get("/allocation")
async def get_all_holdings_for_user(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get all holdings across user's portfolios for the Portfolio page."""
    cache_key = f"portfolio:alloc:{current_user.id}"
    cached = await cache_get(cache_key)
    if cached is not None:
        return cached

    p_result = await db.execute(
        select(Portfolio).where(Portfolio.user_id == current_user.id)
    )
    portfolios = p_result.scalars().all()
    if not portfolios:
        return []

    portfolio_ids = [p.id for p in portfolios]
    h_result = await db.execute(
        select(Holding).where(Holding.portfolio_id.in_(portfolio_ids))
    )
    holdings = h_result.scalars().all()
    if not holdings:
        return []

    # Batch-fetch all referenced Assets in 1 query (eliminates N+1)
    asset_ids = list({h.asset_id for h in holdings if h.asset_id})
    assets_by_id = {}
    if asset_ids:
        a_result = await db.execute(select(Asset).where(Asset.id.in_(asset_ids)))
        assets_by_id = {a.id: a for a in a_result.scalars().all()}

    items = []
    for h in holdings:
        asset = assets_by_id.get(h.asset_id)
        d = h.to_dict()
        d["asset_symbol"] = asset.symbol if asset else "ASSET"
        d["asset_name"] = asset.name if asset else "Unknown Asset"
        d["asset_type"] = asset.type.value if asset and asset.type else "stock"
        d["unrealized_pnl"] = float(h.unrealized_pnl or 0)
        d["unrealized_pnl_pct"] = float(h.unrealized_pnl_pct or 0)
        items.append(d)

    await cache_set(cache_key, items, ttl=60)
    return items


@router.post("/sync-prices")
async def sync_portfolio_prices(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Fetch live market prices for all holdings and recalculate P&L."""
    p_result = await db.execute(
        select(Portfolio).where(Portfolio.user_id == current_user.id)
    )
    portfolios = p_result.scalars().all()
    if not portfolios:
        return {"updated_count": 0, "total_holdings": 0}

    portfolio_ids = [p.id for p in portfolios]
    h_result = await db.execute(
        select(Holding).where(Holding.portfolio_id.in_(portfolio_ids))
    )
    holdings = h_result.scalars().all()
    if not holdings:
        return {"updated_count": 0, "total_holdings": 0}

    market_service = await get_market_data_service()
    updated_count = 0
    now = datetime.now(timezone.utc)

    for holding in holdings:
        asset = await db.get(Asset, holding.asset_id)
        if not asset:
            continue

        live_price: Optional[Decimal] = None
        try:
            if asset.type == AssetType.CRYPTO:
                quote = await market_service.get_crypto_price(asset.symbol)
                if quote and quote.get("price_inr"):
                    live_price = Decimal(str(quote["price_inr"]))
            elif asset.type in (AssetType.STOCK, AssetType.ETF):
                quote = await market_service.get_stock_quote(asset.symbol)
                if not quote or not quote.get("price"):
                    quote = await market_service.get_stock_quote(f"{asset.symbol}.NS")
                if quote and quote.get("price"):
                    live_price = Decimal(str(quote["price"]))
        except Exception:
            live_price = None

        if live_price and live_price > 0:
            asset.current_price = live_price
            asset.price_updated_at = now
            holding.current_price = live_price
            holding.price_updated_at = now
            holding.current_value = holding.quantity * live_price
            holding.unrealized_pnl = holding.current_value - holding.total_invested
            holding.unrealized_pnl_pct = (
                (holding.unrealized_pnl / holding.total_invested * Decimal("100"))
                if holding.total_invested > 0
                else Decimal("0")
            )
            updated_count += 1

    await db.commit()
    return {"updated_count": updated_count, "total_holdings": len(holdings)}


@router.get("/{portfolio_id}", response_model=PortfolioDetailResponse)
async def get_portfolio(
    portfolio_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get portfolio with holdings."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    # Get holdings
    result = await db.execute(
        select(Holding).where(Holding.portfolio_id == portfolio_id)
    )
    holdings = result.scalars().all()

    portfolio_dict = portfolio.to_dict()
    portfolio_dict["holdings"] = [h.to_dict() for h in holdings]
    return portfolio_dict


@router.put("/{portfolio_id}", response_model=PortfolioResponse)
async def update_portfolio(
    portfolio_id: UUID,
    portfolio_data: PortfolioUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a portfolio."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    update_data = portfolio_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(portfolio, field, value)

    await db.commit()
    await db.refresh(portfolio)
    return portfolio.to_dict()


@router.delete("/{portfolio_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_portfolio(
    portfolio_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a portfolio."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    await db.delete(portfolio)
    await db.commit()


# Asset endpoints
@router.get("/assets/", response_model=List[AssetResponse])
async def list_assets(
    type: Optional[AssetType] = Query(None),
    exchange: Optional[AssetExchange] = Query(None),
    search: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db_session),
):
    """List all assets (public data)."""
    query = select(Asset)

    if type:
        query = query.where(Asset.type == type)
    if exchange:
        query = query.where(Asset.exchange == exchange)
    if search:
        query = query.where(Asset.symbol.ilike(f"%{search}%") | Asset.name.ilike(f"%{search}%"))

    query = query.order_by(Asset.symbol)
    result = await db.execute(query)
    assets = result.scalars().all()
    return [a.to_dict() for a in assets]


@router.get("/assets/{asset_id}", response_model=AssetResponse)
async def get_asset(
    asset_id: UUID,
    db: AsyncSession = Depends(get_db_session),
):
    """Get asset details."""
    asset = await db.get(Asset, asset_id)
    if not asset:
        raise NotFoundError("Asset not found")
    return asset.to_dict()


# Holding endpoints
@router.get("/{portfolio_id}/holdings", response_model=List[HoldingResponse])
async def list_holdings(
    portfolio_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List holdings for a portfolio."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    result = await db.execute(
        select(Holding).where(Holding.portfolio_id == portfolio_id)
    )
    holdings = result.scalars().all()
    return [h.to_dict() for h in holdings]


async def _resolve_user_portfolio(
    portfolio_id: str,
    db: AsyncSession,
    current_user: User,
) -> Portfolio:
    if portfolio_id == "default":
        res = await db.execute(
            select(Portfolio).where(Portfolio.user_id == current_user.id).limit(1)
        )
        portfolio = res.scalar_one_or_none()
        if not portfolio:
            portfolio = Portfolio(
                user_id=current_user.id,
                name="Primary Portfolio",
                description="Default investment portfolio",
                is_default=True,
                target_allocation={},
            )
            db.add(portfolio)
            await db.flush()
        return portfolio
    try:
        pid = UUID(portfolio_id)
    except ValueError:
        raise NotFoundError("Portfolio not found")
    portfolio = await db.get(Portfolio, pid)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")
    return portfolio


@router.post("/{portfolio_id}/holdings", response_model=HoldingResponse, status_code=status.HTTP_201_CREATED)
async def create_holding(
    portfolio_id: str,
    holding_data: HoldingCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Add a holding to portfolio."""
    portfolio = await _resolve_user_portfolio(portfolio_id, db, current_user)

    asset = None
    if holding_data.asset_id:
        asset = await db.get(Asset, holding_data.asset_id)
        if not asset:
            raise NotFoundError("Asset not found")
    else:
        symbol = (holding_data.asset_symbol or "").strip().upper()
        if not symbol:
            raise ValidationError("Either asset_id or asset_symbol is required")
        asset_type = holding_data.asset_type or AssetType.STOCK
        res = await db.execute(
            select(Asset).where(Asset.symbol == symbol).limit(1)
        )
        asset = res.scalar_one_or_none()
        if not asset:
            exchange = (
                AssetExchange.CRYPTO_EXCHANGE
                if asset_type == AssetType.CRYPTO
                else AssetExchange.AMFI
                if asset_type == AssetType.MUTUAL_FUND
                else AssetExchange.NSE
            )
            asset = Asset(
                symbol=symbol,
                name=(holding_data.asset_name or symbol).strip(),
                type=asset_type,
                exchange=exchange,
                currency="INR",
                current_price=holding_data.avg_buy_price,
            )
            db.add(asset)
            await db.flush()

    # Check if holding already exists for this portfolio + asset
    existing_res = await db.execute(
        select(Holding).where(
            Holding.portfolio_id == portfolio.id,
            Holding.asset_id == asset.id,
        )
    )
    holding = existing_res.scalar_one_or_none()
    if holding:
        total_qty = holding.quantity + holding_data.quantity
        total_cost = holding.total_invested + (holding_data.quantity * holding_data.avg_buy_price)
        holding.quantity = total_qty
        holding.total_invested = total_cost
        holding.avg_buy_price = total_cost / total_qty
        holding.current_value = total_qty * (asset.current_price or holding.avg_buy_price)
        holding.unrealized_pnl = holding.current_value - holding.total_invested
        holding.unrealized_pnl_pct = (
            (holding.unrealized_pnl / holding.total_invested * Decimal("100"))
            if holding.total_invested > 0
            else Decimal("0")
        )
    else:
        invested = holding_data.quantity * holding_data.avg_buy_price
        holding = Holding(
            portfolio_id=portfolio.id,
            asset_id=asset.id,
            quantity=holding_data.quantity,
            avg_buy_price=holding_data.avg_buy_price,
            total_invested=invested,
            current_price=holding_data.avg_buy_price,
            current_value=invested,
            unrealized_pnl=Decimal("0"),
            unrealized_pnl_pct=Decimal("0"),
            platform=holding_data.platform or "manual",
        )
        db.add(holding)

    await db.commit()
    await db.refresh(holding)
    d = holding.to_dict()
    d["asset_symbol"] = asset.symbol
    d["asset_name"] = asset.name
    d["asset_type"] = asset.type.value if asset.type else "stock"
    return d


@router.put("/{portfolio_id}/holdings/{holding_id}", response_model=HoldingResponse)
async def update_holding(
    portfolio_id: UUID,
    holding_id: UUID,
    holding_data: HoldingUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a holding."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    holding = await db.get(Holding, holding_id)
    if not holding or holding.portfolio_id != portfolio_id:
        raise NotFoundError("Holding not found")

    update_data = holding_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(holding, field, value)

    # Recalculate totals
    if holding.quantity and holding.avg_buy_price:
        holding.total_invested = holding.quantity * holding.avg_buy_price

    await db.commit()
    await db.refresh(holding)
    return holding.to_dict()


@router.delete("/{portfolio_id}/holdings/{holding_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_holding(
    portfolio_id: str,
    holding_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a holding."""
    portfolio = await _resolve_user_portfolio(portfolio_id, db, current_user)

    holding = await db.get(Holding, holding_id)
    if not holding or holding.portfolio_id != portfolio.id:
        raise NotFoundError("Holding not found")

    await db.delete(holding)
    await db.commit()


@router.get("/{portfolio_id}/allocation")
async def get_portfolio_allocation(
    portfolio_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get portfolio allocation breakdown by asset type."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    result = await db.execute(
        select(Holding).where(Holding.portfolio_id == portfolio_id)
    )
    holdings = result.scalars().all()

    # Calculate allocation by asset type
    allocation = {}
    total_value = Decimal("0")

    for holding in holdings:
        asset = await db.get(Asset, holding.asset_id)
        if asset:
            asset_type = asset.type.value
            value = holding.current_value or Decimal("0")
            if asset_type in allocation:
                allocation[asset_type] += value
            else:
                allocation[asset_type] = value
            total_value += value

    # Convert to percentages
    allocation_pct = {
        k: round((v / total_value * 100), 2) if total_value > 0 else 0
        for k, v in allocation.items()
    }

    return {
        "total_value": total_value,
        "allocation": allocation,
        "allocation_percentage": allocation_pct,
    }