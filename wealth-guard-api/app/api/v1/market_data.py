"""Market Data API routes."""

from datetime import datetime, timedelta
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db_session
from app.core.exceptions import ExternalServiceError
from app.services.market_data import get_market_data_service
from app.models.market_data import MarketAnalysisSnapshot, SectorPerformanceSnapshot

router = APIRouter(prefix="/market", tags=["Market Data"])


@router.get("/overview", response_model=dict)
async def get_market_overview(
    db: AsyncSession = Depends(get_db_session),
):
    """Get current market overview."""
    try:
        market_service = await get_market_data_service()
        overview = await market_service.get_market_overview()
        return overview
    except Exception as e:
        raise ExternalServiceError(f"Market data service error: {str(e)}")


@router.get("/indices", response_model=dict)
async def get_indices(
    db: AsyncSession = Depends(get_db_session),
):
    """Get major indices data."""
    try:
        market_service = await get_market_data_service()
        overview = await market_service.get_market_overview()
        return {
            "nifty": overview.get("nifty"),
            "bank_nifty": overview.get("bank_nifty"),
            "sensex": overview.get("sensex"),
        }
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/sector-performance", response_model=dict)
async def get_sector_performance(
    sector: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db_session),
):
    """Get sector performance data."""
    try:
        market_service = await get_market_data_service()
        data = await market_service.get_sector_performance()
        if sector:
            return {sector: data.get(sector)}
        return data
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/crypto/price", response_model=dict)
async def get_crypto_price(
    symbol: str = Query(..., min_length=1, max_length=20),
    db: AsyncSession = Depends(get_db_session),
):
    """Get cryptocurrency price."""
    try:
        market_service = await get_market_data_service()
        price = await market_service.get_crypto_price(symbol)
        return {"symbol": symbol, "price": price}
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/fd/rates", response_model=dict)
async def get_fd_rates(
    bank: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db_session),
):
    """Get fixed deposit rates."""
    try:
        market_service = await get_market_data_service()
        rates = await market_service.get_fixed_deposit_rates()
        if bank:
            return {bank: rates.get(bank)}
        return rates
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/analysis", response_model=dict)
async def get_market_analysis(
    db: AsyncSession = Depends(get_db_session),
):
    """Get current market condition analysis."""
    try:
        market_service = await get_market_data_service()
        analysis = await market_service.analyze_market_conditions()
        return analysis
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/sip/funds", response_model=dict)
async def get_sip_funds(
    risk_profile: str = Query(default="moderate"),
    db: AsyncSession = Depends(get_db_session),
):
    """Get recommended SIP funds for risk profile."""
    try:
        market_service = await get_market_data_service()
        # Mock data structure based on investment advisor
        from app.services.investment_advisor import get_investment_advisor
        advisor = await get_investment_advisor()
        recommendations = await advisor.get_sip_recommendations(
            invest_amount=Decimal("5000"),
            risk_profile=risk_profile,
            goal_horizon="5y",
        )
        return {
            "risk_profile": risk_profile,
            "recommendations": recommendations[:5] if recommendations else [],
        }
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")


@router.get("/stocks/search", response_model=dict)
async def search_stocks(
    query: str = Query(..., min_length=1, max_length=50),
    db: AsyncSession = Depends(get_db_session),
):
    """Search for stocks by name or symbol."""
    try:
        from app.services.market_data import get_market_data_service
        market_service = await get_market_data_service()

        # Simple search - return mock/top stocks
        # In production, would use real API
        results = [
            {"symbol": "RELIANCE", "name": "Reliance Industries", "type": "STOCK"},
            {"symbol": "TCS", "name": "Tata Consultancy Services", "type": "STOCK"},
            {"symbol": "HDFCBANK", "name": "HDFC Bank", "type": "STOCK"},
        ]

        # Filter if symbol requested
        filtered = [
            s for s in results if query.upper() in s["symbol"] or query.lower() in s["name"].lower()
        ]

        return {
            "query": query,
            "results": filtered if filtered else results[:3],
        }
    except Exception as e:
        raise ExternalServiceError(f"Market data error: {str(e)}")