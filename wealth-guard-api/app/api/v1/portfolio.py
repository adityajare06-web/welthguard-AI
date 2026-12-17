"""Portfolio API routes."""

from datetime import date
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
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


@router.post("/{portfolio_id}/holdings", response_model=HoldingResponse, status_code=status.HTTP_201_CREATED)
async def create_holding(
    portfolio_id: UUID,
    holding_data: HoldingCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Add a holding to portfolio."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    asset = await db.get(Asset, holding_data.asset_id)
    if not asset:
        raise NotFoundError("Asset not found")

    holding = Holding(
        portfolio_id=portfolio_id,
        asset_id=holding_data.asset_id,
        quantity=holding_data.quantity,
        avg_buy_price=holding_data.avg_buy_price,
        total_invested=holding_data.quantity * holding_data.avg_buy_price,
        current_value=holding_data.quantity * (holding_data.avg_buy_price or Decimal("0")),
    )
    db.add(holding)
    await db.commit()
    await db.refresh(holding)
    return holding.to_dict()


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
    portfolio_id: UUID,
    holding_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a holding."""
    portfolio = await db.get(Portfolio, portfolio_id)
    if not portfolio or portfolio.user_id != current_user.id:
        raise NotFoundError("Portfolio not found")

    holding = await db.get(Holding, holding_id)
    if not holding or holding.portfolio_id != portfolio_id:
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