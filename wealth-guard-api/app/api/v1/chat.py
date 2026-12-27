"""Chat API routes with AI integration."""

from typing import Optional
from uuid import UUID, uuid4
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from decimal import Decimal
from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession
import json
import re

from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import decode_token, verify_token_type
from app.core.exceptions import AuthenticationError
from app.api.v1.deps import get_optional_user
from app.models.user import User
from app.models.chat import ChatSession, ChatMessage, ChatRole, ChatSessionStatus
from app.models.transaction import Transaction, TransactionType
from app.models.portfolio import Asset, AssetExchange, AssetType, Holding, Portfolio
from app.models.networth import Property, CryptoWallet, Debt
from app.models.investment import InvestmentGoal
from app.services.investment_advisor import get_investment_advisor
from app.services.market_data import get_market_data_service
from app.services.ai_chat import extract_holdings_from_image, generate_llm_response

router = APIRouter(prefix="/chat", tags=["Chat"])

# In-memory session store for local/dev chat persistence
_CHAT_SESSIONS: dict[str, dict] = {
    "active": {
        "id": "active",
        "title": "Portfolio Analysis",
        "created_at": datetime.now(timezone.utc).isoformat(),
        "messages": [
            {
                "id": "msg_welcome",
                "role": "assistant",
                "content": "Welcome to WealthGuard AI Analyst. Ask me about FD rates, SIP recommendations, Indian stocks, market outlook, or your net worth.",
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        ],
    }
}


class CreateSessionRequest(BaseModel):
    title: Optional[str] = "New Chat"


class SendMessageRequest(BaseModel):
    content: str = Field(..., min_length=1, max_length=4000)


async def _build_user_financial_context(db: AsyncSession, user: User) -> str:
    """Summarize the authenticated user's real finances for personalized AI advice."""
    lines = [f"Client: {user.full_name} (Risk Profile: {user.risk_profile.value if user.risk_profile else 'moderate'}, Currency: {user.currency})"]

    # Transactions summary
    tx_res = await db.execute(select(Transaction).where(Transaction.user_id == user.id))
    txs = tx_res.scalars().all()
    if txs:
        inc = sum((t.amount for t in txs if t.type == TransactionType.INCOME), Decimal("0"))
        exp = sum((t.amount for t in txs if t.type == TransactionType.EXPENSE), Decimal("0"))
        lines.append(f"Cashflow ({len(txs)} txns): Total Income ₹{inc:,.0f}, Total Expenses ₹{exp:,.0f}, Net ₹{(inc - exp):,.0f}")

    # Portfolio summary
    p_res = await db.execute(select(Portfolio).where(Portfolio.user_id == user.id))
    portfolios = p_res.scalars().all()
    if portfolios:
        p_ids = [p.id for p in portfolios]
        h_res = await db.execute(select(Holding).where(Holding.portfolio_id.in_(p_ids)))
        holdings = h_res.scalars().all()
        if holdings:
            total_val = sum((h.current_value or Decimal("0") for h in holdings), Decimal("0"))
            top_holdings = holdings[:5]
            top_asset_ids = list({h.asset_id for h in top_holdings if h.asset_id})
            assets_by_id = {}
            if top_asset_ids:
                a_res = await db.execute(select(Asset).where(Asset.id.in_(top_asset_ids)))
                assets_by_id = {a.id: a for a in a_res.scalars().all()}
            holding_strs = []
            for h in top_holdings:
                asset = assets_by_id.get(h.asset_id)
                sym = asset.symbol if asset else "ASSET"
                holding_strs.append(f"{sym}: ₹{(h.current_value or 0):,.0f}")
            lines.append(f"Portfolio ({len(holdings)} holdings, total ₹{total_val:,.0f}): " + ", ".join(holding_strs))

    # Net Worth summary
    props = (await db.execute(select(Property).where(Property.user_id == user.id))).scalars().all()
    cryptos = (await db.execute(select(CryptoWallet).where(CryptoWallet.user_id == user.id))).scalars().all()
    debts = (await db.execute(select(Debt).where(Debt.user_id == user.id))).scalars().all()
    if props or cryptos or debts:
        prop_val = sum((p.current_value for p in props), Decimal("0"))
        crypto_val = sum((w.balance or Decimal("0") for w in cryptos), Decimal("0"))
        debt_val = sum((d.outstanding_amount for d in debts), Decimal("0"))
        lines.append(f"Balance Sheet: Properties ₹{prop_val:,.0f}, Crypto Units {crypto_val}, Liabilities/Debt ₹{debt_val:,.0f}")

    # Goals summary
    goals = (await db.execute(select(InvestmentGoal).where(InvestmentGoal.user_id == user.id))).scalars().all()
    if goals:
        goal_strs = [f"{g.name} (Target ₹{g.target_amount:,.0f})" for g in goals[:4]]
        lines.append("Goals: " + ", ".join(goal_strs))

    return "\n".join(lines)


def _serialize_session(session: ChatSession) -> dict:
    return {
        "id": str(session.id),
        "title": session.title,
        "message_count": session.message_count,
        "created_at": session.created_at.isoformat(),
        "last_message_at": session.last_message_at.isoformat() if session.last_message_at else session.created_at.isoformat(),
        "messages": [
            {
                "id": str(m.id),
                "role": m.role.value,
                "content": m.content,
                "created_at": m.created_at.isoformat(),
            }
            for m in (session.messages or [])
            if not m.is_deleted
        ],
    }


async def _get_or_create_default_db_session(db: AsyncSession, user: User) -> ChatSession:
    res = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == user.id)
        .order_by(desc(ChatSession.updated_at))
        .limit(1)
    )
    session = res.scalar_one_or_none()
    if not session:
        now = datetime.now(timezone.utc)
        session = ChatSession(
            user_id=user.id,
            title="Wealth Advisory",
            status=ChatSessionStatus.ACTIVE,
            message_count=1,
            last_message_at=now,
        )
        db.add(session)
        await db.flush()
        welcome = ChatMessage(
            session_id=session.id,
            role=ChatRole.ASSISTANT,
            content=f"Welcome back, {user.full_name.split()[0]}. I have access to your WealthGuard portfolio, cashflow, and goals. Ask me anything about your finances.",
        )
        db.add(welcome)
        await db.commit()
        await db.refresh(session)
    return session


@router.post("/sessions", response_model=dict)
async def create_chat_session(
    body: Optional[CreateSessionRequest] = None,
    db: AsyncSession = Depends(get_db_session),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Create a new chat session."""
    try:
        title = (body.title if body and body.title else "New Chat").strip()
        if current_user:
            now = datetime.now(timezone.utc)
            session = ChatSession(
                user_id=current_user.id,
                title=title,
                status=ChatSessionStatus.ACTIVE,
                message_count=1,
                last_message_at=now,
            )
            db.add(session)
            await db.flush()
            welcome = ChatMessage(
                session_id=session.id,
                role=ChatRole.ASSISTANT,
                content="Session started. Ask me about your portfolio, FD rates, SIPs, stocks, or financial goals.",
            )
            db.add(welcome)
            await db.commit()
            await db.refresh(session)
            return _serialize_session(session)

        session_id = f"session_{uuid4().hex[:8]}"
        now = datetime.now(timezone.utc).isoformat()
        session = {
            "id": session_id,
            "title": title,
            "created_at": now,
            "messages": [
                {
                    "id": f"msg_{uuid4().hex[:8]}",
                    "role": "assistant",
                    "content": "Session started. Ask me about FD rates, SIPs, stocks, market trends, or portfolio strategy.",
                    "created_at": now,
                }
            ],
        }
        _CHAT_SESSIONS[session_id] = session
        return session
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sessions", response_model=dict)
async def get_chat_sessions(
    db: AsyncSession = Depends(get_db_session),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Get user's chat sessions."""
    try:
        if current_user:
            res = await db.execute(
                select(ChatSession)
                .where(ChatSession.user_id == current_user.id)
                .order_by(desc(ChatSession.updated_at))
            )
            sessions = res.scalars().all()
            if not sessions:
                default_s = await _get_or_create_default_db_session(db, current_user)
                sessions = [default_s]
            return {
                "sessions": [
                    {
                        "id": str(s.id),
                        "title": s.title,
                        "message_count": s.message_count,
                        "created_at": s.created_at.isoformat(),
                        "last_message_at": s.last_message_at.isoformat() if s.last_message_at else s.created_at.isoformat(),
                    }
                    for s in sessions
                ]
            }

        sessions = [
            {
                "id": s["id"],
                "title": s["title"],
                "message_count": len(s["messages"]),
                "created_at": s["created_at"],
                "last_message_at": s["messages"][-1]["created_at"] if s["messages"] else s["created_at"],
            }
            for s in _CHAT_SESSIONS.values()
        ]
        return {"sessions": sessions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/sessions/{session_id}", response_model=dict)
async def get_chat_session(
    session_id: str,
    db: AsyncSession = Depends(get_db_session),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Get chat session with messages."""
    try:
        if current_user:
            session = None
            if session_id != "active":
                try:
                    sid = UUID(session_id)
                    session = await db.get(ChatSession, sid)
                    if session and session.user_id != current_user.id:
                        session = None
                except ValueError:
                    session = None
            if not session:
                session = await _get_or_create_default_db_session(db, current_user)
            return _serialize_session(session)

        session = _CHAT_SESSIONS.get(session_id) or _CHAT_SESSIONS["active"]
        return session
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sessions/{session_id}/messages", response_model=dict)
async def send_chat_message(
    session_id: str,
    body: SendMessageRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Send a message in a chat session."""
    try:
        advisor = await get_investment_advisor()
        market_service = await get_market_data_service()

        local_context = await _generate_ai_response(
            body.content, advisor, market_service
        )
        context_parts = []
        if "I'm Wealth Guard AI" not in local_context:
            context_parts.append(local_context)

        if current_user:
            session = None
            if session_id != "active":
                try:
                    sid = UUID(session_id)
                    session = await db.get(ChatSession, sid)
                    if session and session.user_id != current_user.id:
                        session = None
                except ValueError:
                    session = None
            if not session:
                session = await _get_or_create_default_db_session(db, current_user)

            user_ctx = await _build_user_financial_context(db, current_user)
            if user_ctx:
                context_parts.append(user_ctx)

            user_msg = ChatMessage(
                session_id=session.id,
                role=ChatRole.USER,
                content=body.content,
            )
            db.add(user_msg)
            await db.flush()

            history = [
                {"role": m.role.value, "content": m.content}
                for m in (session.messages or [])
                if not m.is_deleted
            ]
            history.append({"role": "user", "content": body.content})

            llm_reply = await generate_llm_response(
                user_message=body.content,
                history=history,
                financial_context="\n\n".join(context_parts),
            )
            response_text = llm_reply or local_context

            assistant_msg = ChatMessage(
                session_id=session.id,
                role=ChatRole.ASSISTANT,
                content=response_text,
            )
            db.add(assistant_msg)
            session.message_count = (session.message_count or 0) + 2
            session.last_message_at = datetime.now(timezone.utc)
            await db.commit()
            await db.refresh(user_msg)
            await db.refresh(assistant_msg)

            return {
                "response": response_text,
                "session_id": str(session.id),
                "message_type": "ai_response",
                "user_message": {
                    "id": str(user_msg.id),
                    "role": "user",
                    "content": user_msg.content,
                    "created_at": user_msg.created_at.isoformat(),
                },
                "assistant_message": {
                    "id": str(assistant_msg.id),
                    "role": "assistant",
                    "content": assistant_msg.content,
                    "created_at": assistant_msg.created_at.isoformat(),
                },
            }

        session = _CHAT_SESSIONS.get(session_id)
        if not session:
            session = {
                "id": session_id,
                "title": body.content[:40],
                "created_at": datetime.now(timezone.utc).isoformat(),
                "messages": [],
            }
            _CHAT_SESSIONS[session_id] = session

        user_msg = {
            "id": f"msg_{uuid4().hex[:8]}",
            "role": "user",
            "content": body.content,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        session["messages"].append(user_msg)

        llm_reply = await generate_llm_response(
            user_message=body.content,
            history=session["messages"],
            financial_context="\n\n".join(context_parts),
        )
        response_text = llm_reply or local_context

        assistant_msg = {
            "id": f"msg_{uuid4().hex[:8]}",
            "role": "assistant",
            "content": response_text,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        session["messages"].append(assistant_msg)

        return {
            "response": response_text,
            "session_id": session_id,
            "message_type": "ai_response",
            "user_message": user_msg,
            "assistant_message": assistant_msg,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sessions/{session_id}/import-screenshot", response_model=dict)
async def import_holdings_from_screenshot(
    session_id: str,
    file: UploadFile = File(...),
    prompt: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: Optional[User] = Depends(get_optional_user),
):
    """Extract holdings from a broker screenshot (Angel One, Zerodha, Groww) and add them to Portfolio."""
    try:
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Uploaded image is empty.")

        mime_type = file.content_type or "image/png"
        extracted = await extract_holdings_from_image(image_bytes, mime_type=mime_type)

        if not extracted:
            reply_text = (
                "I couldn't detect any stock or ETF holdings in that screenshot. "
                "Please upload a clear screenshot showing the symbol, quantity, and average buy price."
            )
            return {
                "imported_count": 0,
                "holdings": [],
                "response": reply_text,
                "session_id": session_id,
            }

        imported_items = []
        if current_user:
            # Resolve or create user's Primary Portfolio
            p_res = await db.execute(
                select(Portfolio).where(Portfolio.user_id == current_user.id).limit(1)
            )
            portfolio = p_res.scalar_one_or_none()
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

            now = datetime.now(timezone.utc)
            for item in extracted:
                sym = item["asset_symbol"]
                raw_type = item.get("asset_type", "stock")
                asset_type = (
                    AssetType.ETF if raw_type == "etf"
                    else AssetType.MUTUAL_FUND if raw_type == "mutual_fund"
                    else AssetType.STOCK
                )
                exchange = AssetExchange.AMFI if asset_type == AssetType.MUTUAL_FUND else AssetExchange.NSE

                a_res = await db.execute(select(Asset).where(Asset.symbol == sym).limit(1))
                asset = a_res.scalar_one_or_none()
                ltp = Decimal(str(item["current_price"])) if item.get("current_price") else Decimal(str(item["avg_buy_price"]))
                if not asset:
                    asset = Asset(
                        symbol=sym,
                        name=item["asset_name"],
                        type=asset_type,
                        exchange=exchange,
                        currency="INR",
                        current_price=ltp,
                        price_updated_at=now,
                    )
                    db.add(asset)
                    await db.flush()
                else:
                    asset.current_price = ltp
                    asset.price_updated_at = now

                qty = Decimal(str(item["quantity"]))
                atp = Decimal(str(item["avg_buy_price"]))

                h_res = await db.execute(
                    select(Holding).where(
                        Holding.portfolio_id == portfolio.id,
                        Holding.asset_id == asset.id,
                    )
                )
                holding = h_res.scalar_one_or_none()
                if holding:
                    holding.quantity = qty
                    holding.avg_buy_price = atp
                    holding.total_invested = qty * atp
                else:
                    holding = Holding(
                        portfolio_id=portfolio.id,
                        asset_id=asset.id,
                        quantity=qty,
                        avg_buy_price=atp,
                        total_invested=qty * atp,
                        platform="angel_one",
                    )
                    db.add(holding)

                holding.current_price = ltp
                holding.price_updated_at = now
                holding.current_value = qty * ltp
                holding.unrealized_pnl = holding.current_value - holding.total_invested
                holding.unrealized_pnl_pct = (
                    (holding.unrealized_pnl / holding.total_invested * Decimal("100"))
                    if holding.total_invested > 0
                    else Decimal("0")
                )
                imported_items.append(item)

            # Save chat messages to session
            session = None
            if session_id != "active":
                try:
                    session = await db.get(ChatSession, UUID(session_id))
                    if session and session.user_id != current_user.id:
                        session = None
                except ValueError:
                    session = None
            if not session:
                session = await _get_or_create_default_db_session(db, current_user)

            summary_lines = [
                f"**Imported {len(imported_items)} holdings from your screenshot into your Portfolio:**",
                "",
                *[
                    f"- **{x['asset_symbol']}**: {x['quantity']} units @ ₹{x['avg_buy_price']:.2f}"
                    + (f" (LTP ₹{x['current_price']:.2f})" if x.get("current_price") else "")
                    for x in imported_items
                ],
                "",
                "You can view and manage them anytime on the **Portfolio** page.",
            ]
            reply_text = "\n".join(summary_lines)

            user_msg = ChatMessage(
                session_id=session.id,
                role=ChatRole.USER,
                content=prompt.strip() if prompt and prompt.strip() else f"[Uploaded broker screenshot: {file.filename}]",
            )
            assistant_msg = ChatMessage(
                session_id=session.id,
                role=ChatRole.ASSISTANT,
                content=reply_text,
            )
            db.add(user_msg)
            db.add(assistant_msg)
            session.message_count = (session.message_count or 0) + 2
            session.last_message_at = now
            await db.commit()

            return {
                "imported_count": len(imported_items),
                "holdings": imported_items,
                "response": reply_text,
                "session_id": str(session.id),
            }

        return {
            "imported_count": len(extracted),
            "holdings": extracted,
            "response": f"Detected {len(extracted)} holdings (sign in to save them to your portfolio).",
            "session_id": session_id,
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


async def _generate_ai_response(
    content: str,
    advisor,
    market_service,
) -> str:
    """Generate AI response based on user content."""
    content_lower = content.lower()
    response_parts = []

    # Check for FD-related queries
    if any(
        kw in content_lower for kw in ["fd", "fixed deposit", "bank", "interest rate"]
    ):
        if "suggestion" in content_lower or "recommend" in content_lower:
            # Extract investment amount if mentioned
            import re
            amount_match = re.search(r'₹?\s*([0-9,]+)', content)
            invest_amount = Decimal(
                amount_match.group(1).replace(",", "")
            ) if amount_match else Decimal("100000")

            fd_recs = await advisor.get_fd_recommendations(
                invest_amount=invest_amount
            )
            if fd_recs:
                top_fd = fd_recs[0]
                response_parts.append(
                    f"Based on your query, here are the best FD recommendations:\n\n"
                    f"🏦 **{top_fd['bank_name']}** - {top_fd['tenure']}\n"
                    f"💰 **Interest Rate:** {top_fd['interest_rate']}%\n"
                    f"📊 **Effective Annual Yield:** {top_fd['effective_annual_yield']}%\n"
                    f"💵 **Post-Tax Yield (30% bracket):** {top_fd['post_tax_yield_30']}%\n\n"
                    f"*Note: Rates subject to change. Please verify with the bank before investing.*"
                )
            else:
                response_parts.append(
                    "I'm unable to fetch FD recommendations at the moment. Please try again later."
                )

    # Check for SIP-related queries
    elif any(
        kw in content_lower for kw in ["sip", "mutual fund", "fund", "systematic"]
    ):
        import re
        amount_match = re.search(r'₹?\s*([0-9,]+)', content)
        invest_amount = Decimal(
            amount_match.group(1).replace(",", "")
        ) if amount_match else Decimal("5000")

        amount_monthly = Decimal(
            amount_match.group(1).replace(",", "")
        ) if amount_match else Decimal("5000")

        sip_recs = await advisor.get_sip_recommendations(
            invest_amount=amount_monthly
        )
        if sip_recs:
            top_sip = sip_recs[0]
            response_parts.append(
                f"Based on your investment amount of ₹{amount_monthly:,}/month, here are my SIP recommendations:\n\n"
                f"📊 **Top Recommendation:** {top_sip['fund_name']}\n"
                f"🏷️ **Category:** {top_sip['fund_category']}\n"
                f"💵 **Suggested SIP Amount:** ₹{top_sip['suggested_sip_amount']:,}/month\n"
                f"📈 **Expected Returns:** 1Y: {top_sip['expected_return_1y']}%, 3Y: {top_sip['expected_return_3y']}%, 5Y: {top_sip['expected_return_5y']}%\n"
                f"🎯 **AI Score:** {top_sip['ai_score']}/100\n"
                f"⚠️ **Risk Level:** {top_sip['risk_level']}\n\n"
                f"*Past performance is not a guarantee of future results. Please consult your financial advisor.*"
            )
        else:
            response_parts.append(
                "I'm unable to fetch SIP recommendations at the moment. Please try again later."
            )

    # Check for stock-related queries
    elif any(
        kw in content_lower for kw in ["stock", "share", "equity", "buy", "sell"]
    ):
        import re
        # Try to extract stock symbol
        symbol_match = re.search(r'([A-Z]{2,10})', content)
        symbol = symbol_match.group(1) if symbol_match else None

        stock_recs = await advisor.get_stock_recommendations()
        if stock_recs:
            # If specific symbol requested, find it
            if symbol:
                matching = [
                    s for s in stock_recs if s.get('symbol', '').upper() == symbol.upper()
                ]
                if matching:
                    stock = matching[0]
                    response_parts.append(
                        f"📈 **{stock['name']}** ({stock['symbol']})\n"
                        f"💰 **Current Price:** ₹{stock['current_price']}\n"
                        f"🎯 **Target Price:** ₹{stock['target_price']}\n"
                        f"📊 **Upside Potential:** {stock['upside_potential']}%\n"
                        f"⚠️ **Stop Loss:** ₹{stock['stop_loss']}\n"
                        f"🪄 **AI Analysis Score:** {stock['ai_score']}/100\n"
                        f"📝 **Recommendation:** {stock['recommended_action'].title()}\n\n"
                        f"**Analysis:** {stock['ai_reasoning']}\n\n"
                        f"**Key Strengths:** {', '.join(stock['key_strengths'][:3])}\n"
                        f"**Key Risks:** {', '.join(stock['key_risks'][:3])}"
                    )
                else:
                    response_parts.append(
                        f"I couldn't find recommendations for {symbol}. Here are some top stock picks:\n"
                        + "\n".join(
                            [
                                f"- {s['symbol']}: {s['recommended_action'].title()} (AI Score: {s['ai_score']}/100)"
                                for s in stock_recs[:3]
                            ]
                        )
                    )
            else:
                # General stock recommendations
                response_parts.append(
                    "Here are some top stock recommendations based on current analysis:\n"
                    + "\n".join(
                        [
                            f"- **{s['symbol']}** ({s['name']}): {s['recommended_action'].title()} "
                            f"(Upside: {s['upside_potential']}%, AI Score: {s['ai_score']}/100)"
                            for s in stock_recs[:3]
                        ]
                    )
                )
        else:
            response_parts.append(
                "I'm unable to fetch stock recommendations at the moment. Please try again later."
            )

    # Check for market analysis queries
    elif any(
        kw in content_lower for kw in ["market", "trend", "outlook", "nifty", "sensex"]
    ):
        market_analysis = await advisor.analyze_market_conditions()
        response_parts.append(
            f"📊 **Market Analysis**\n\n"
            f"**Regime:** {market_analysis['regime'].title()}\n"
            f"**Outlook:** {market_analysis['outlook'].title()}\n\n"
            f"**Key Risks:** {', '.join(market_analysis['key_risks'])}\n\n"
            f"**Opportunities:** {', '.join(market_analysis['opportunities'])}\n\n"
            f"**Recommended Actions:** {', '.join(market_analysis['recommended_actions'])}\n\n"
            f"*Data as of {market_analysis['timestamp'][:10]}*"
        )

    # Check for net worth or financial planning queries
    elif any(
        kw in content_lower
        for kw in ["net worth", "total assets", "liabilities", "portfolio"]
    ):
        response_parts.append(
            "I can help you analyze your net worth and portfolio! However, I'll need access to your financial data. "
            "Please ensure you've connected your accounts in the Wealth Guard AI app, or provide me with:\n"
            "- Your total assets (property, investments, cash, crypto)\n"
            "- Your total liabilities (loans, credit card debt)\n"
            "- Your investment goals and time horizon"
        )

    # Default helpful response
    if not response_parts:
        response_parts.append(
            "I'm Wealth Guard AI, your personal financial assistant! I can help you with:\n"
            "• FD and investment recommendations\n"
            "• SIP and mutual fund suggestions\n"
            "• Stock analysis and picks\n"
            "• Market condition analysis\n"
            "• Net worth tracking and calculations\n"
            "• Goal-based planning\n\n"
            "Just ask me anything about your finances! 📊"
        )

    return "\n\n".join(response_parts)


# WebSocket endpoint for real-time chat
@router.websocket("/ws/{user_id}")
async def websocket_chat(websocket: WebSocket, user_id: str):
    """WebSocket endpoint for real-time chat."""
    await websocket.accept()

    try:
        advisor = await get_investment_advisor()
        market_service = await get_market_data_service()

        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            content = message_data.get("content", "")

            # Generate response
            response = await _generate_ai_response(content, advisor, market_service)

            # Send back as JSON
            await websocket.send_json({
                "type": "message",
                "role": "assistant",
                "content": response,
                "timestamp": datetime.now(timezone.utc).isoformat(),
            })

    except WebSocketDisconnect:
        pass
    except Exception as e:
        try:
            await websocket.close(code=1011, reason=str(e))
        except:
            pass