"""API v1 router with all endpoints."""

from fastapi import APIRouter

from app.api.v1 import (
    auth,
    transactions,
    portfolio,
    networth,
    investments,
    chat,
    security,
    market_data,
    accounts,
)

api_router = APIRouter()

# Authentication routes
api_router.include_router(auth.router)

# Transaction routes
api_router.include_router(transactions.router)

# Portfolio routes
api_router.include_router(portfolio.router)

# Net Worth routes
api_router.include_router(networth.router)

# Investment Advisory routes
api_router.include_router(investments.router)

# Chat routes
api_router.include_router(chat.router)

# Security routes
api_router.include_router(security.router)

# Market Data routes
api_router.include_router(market_data.router)

# Connected Accounts & Auto-Sync routes
api_router.include_router(accounts.router)