"""Chat API routes with AI integration."""

from typing import Optional
from uuid import uuid4
from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field
from datetime import datetime, timezone
from decimal import Decimal
import json
import re

from app.core.config import settings
from app.core.database import get_db_session
from app.core.security import decode_token, verify_token_type
from app.core.exceptions import AuthenticationError
from app.models.chat import ChatSession, ChatMessage, ChatRole
from app.services.investment_advisor import get_investment_advisor
from app.services.market_data import get_market_data_service
from app.services.ai_chat import generate_llm_response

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


@router.post("/sessions", response_model=dict)
async def create_chat_session(
    body: Optional[CreateSessionRequest] = None,
):
    """Create a new chat session."""
    try:
        title = (body.title if body and body.title else "New Chat").strip()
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
async def get_chat_sessions():
    """Get user's chat sessions."""
    try:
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
):
    """Get chat session with messages."""
    try:
        session = _CHAT_SESSIONS.get(session_id) or _CHAT_SESSIONS["active"]
        return session
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sessions/{session_id}/messages", response_model=dict)
async def send_chat_message(
    session_id: str,
    body: SendMessageRequest,
):
    """Send a message in a chat session."""
    try:
        advisor = await get_investment_advisor()
        market_service = await get_market_data_service()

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

        # Gather local financial context if relevant, then query free LLM
        local_context = await _generate_ai_response(
            body.content, advisor, market_service
        )
        llm_reply = await generate_llm_response(
            user_message=body.content,
            history=session["messages"],
            financial_context=local_context if "I'm Wealth Guard AI" not in local_context else "",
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