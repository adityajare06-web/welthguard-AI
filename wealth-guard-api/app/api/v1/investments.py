"""Investment advisory API routes."""

from datetime import date, datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from decimal import Decimal
from typing import Optional, List, Dict, Any
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db_session
from app.api.v1.deps import get_current_user
from app.services.investment_advisor import get_investment_advisor
from app.models.user import User
from app.models.investment import (
    GoalType,
    GoalStatus,
    InvestmentGoal,
    RecommendationType,
    RecommendationStatus,
)
from pydantic import BaseModel, Field


router = APIRouter(prefix="/investments", tags=["Investments"])


# Request/Response models
class FDRecommendationRequest(BaseModel):
    invest_amount: Decimal = Field(..., description="Investment amount in INR")
    tenure_years: Optional[Decimal] = Field(
        None, description="Preferred tenure in years"
    )
    risk_profile: str = Field(
        default="moderate", description="Risk profile: conservative, moderate, aggressive"
    )
    tax_bracket: str = Field(default="30", description="Tax bracket percentage")


class SIPRecommendationRequest(BaseModel):
    invest_amount: Decimal = Field(..., description="Monthly investment amount in INR")
    risk_profile: str = Field(
        default="moderate", description="Risk profile: conservative, moderate, aggressive"
    )
    goal_horizon: str = Field(
        default="5y", description="Goal horizon: 1y, 3y, 5y, 10y, 15y, 20y+"
    )


class StockRecommendationRequest(BaseModel):
    risk_profile: str = Field(
        default="moderate", description="Risk profile: conservative, moderate, aggressive"
    )
    sector: Optional[str] = Field(
        None, description="Optional sector filter"
    )


class MarketAnalysisRequest(BaseModel):
    pass


# Endpoints


@router.get("/fd/recommendations", response_model=List[Dict[str, Any]])
async def get_fd_recommendations(
    invest_amount: Decimal = Query(
        ..., description="Investment amount in INR"
    ),
    tenure_years: Optional[Decimal] = Query(
        None, description="Preferred tenure in years"
    ),
    risk_profile: str = Query(
        default="moderate", description="Risk profile"
    ),
    tax_bracket: str = Query(default="30", description="Tax bracket percentage"),
):
    """Get FD recommendations based on investment amount, tenure, and tax profile."""
    try:
        advisor = await get_investment_advisor()
        recommendations = await advisor.get_fd_recommendations(
            invest_amount=invest_amount,
            tenure_years=tenure_years,
            risk_profile=risk_profile,
            tax_bracket=tax_bracket,
        )
        return recommendations
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching FD recommendations: {str(e)}"
        )


@router.get("/sip/recommendations", response_model=List[Dict[str, Any]])
async def get_sip_recommendations(
    invest_amount: Decimal = Query(
        ..., description="Monthly investment amount in INR"
    ),
    risk_profile: str = Query(
        default="moderate", description="Risk profile"
    ),
    goal_horizon: str = Query(default="5y", description="Goal horizon"),
):
    """Get SIP/MF recommendations based on amount and risk profile."""
    try:
        advisor = await get_investment_advisor()
        recommendations = await advisor.get_sip_recommendations(
            invest_amount=invest_amount,
            risk_profile=risk_profile,
            goal_horizon=goal_horizon,
        )
        return recommendations
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching SIP recommendations: {str(e)}"
        )


@router.get("/stocks/recommendations", response_model=List[Dict[str, Any]])
async def get_stock_recommendations(
    risk_profile: str = Query(
        default="moderate", description="Risk profile"
    ),
    sector: Optional[str] = Query(
        None, description="Optional sector filter"
    ),
):
    """Get stock recommendations based on risk profile and sector."""
    try:
        advisor = await get_investment_advisor()
        recommendations = await advisor.get_stock_recommendations(
            risk_profile=risk_profile, sector=sector
        )
        return recommendations
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching stock recommendations: {str(e)}"
        )


@router.get("/market/analysis", response_model=Dict[str, Any])
async def get_market_analysis():
    """Get current market condition analysis."""
    try:
        advisor = await get_investment_advisor()
        analysis = await advisor.analyze_market_conditions()
        return analysis
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching market analysis: {str(e)}"
        )


class GoalCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    target_amount: Decimal = Field(..., gt=0)
    target_date: date
    type: GoalType = GoalType.RETIREMENT


@router.get("/goals", response_model=List[Dict[str, Any]])
async def list_investment_goals(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List user's investment goals."""
    result = await db.execute(
        select(InvestmentGoal)
        .where(InvestmentGoal.user_id == current_user.id)
        .order_by(InvestmentGoal.target_date)
    )
    goals = result.scalars().all()
    return [g.to_dict() for g in goals]


@router.post("/goals", response_model=Dict[str, Any], status_code=status.HTTP_201_CREATED)
async def create_investment_goal(
    goal_data: GoalCreateRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new investment goal."""
    target_dt = datetime.combine(goal_data.target_date, datetime.min.time(), tzinfo=timezone.utc)
    goal = InvestmentGoal(
        user_id=current_user.id,
        name=goal_data.name,
        type=goal_data.type,
        target_amount=goal_data.target_amount,
        target_date=target_dt,
        expected_return_rate=Decimal("12.0"),
        risk_profile=current_user.risk_profile.value if current_user.risk_profile else "moderate",
    )
    db.add(goal)
    await db.commit()
    await db.refresh(goal)
    return goal.to_dict()


@router.get("/goals/plan", response_model=Dict[str, Any])
async def get_goal_plan(
    goal_type: Optional[str] = Query(
        None, description="Goal type filter"
    ),
):
    """Get goal-based investment planning."""
    try:
        # In production, this would query the database for user's goals
        # and provide personalized planning
        advisor = await get_investment_advisor()

        # Mock goal plan
        return {
            "retirement": {
                "suggested_monthly_sip": 25000,
                "asset_allocation": {"equity": 60, "debt": 30, "gold": 10},
                "expected_corpus": 30000000,
                "years_to_retirement": 25,
            },
            "child_education": {
                "suggested_monthly_sip": 15000,
                "asset_allocation": {"equity": 70, "debt": 20, "gold": 10},
                "expected_corpus": 20000000,
                "years_to_goal": 15,
            },
            "tax_saving": {
                "suggested_monthly_sip": 10000,
                "asset_allocation": {"equity": 50, "debt": 40, "gold": 10},
                "tax_section": "80C",
                "expected_savings": 150000,
            },
        }
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Error fetching goal plan: {str(e)}"
        )