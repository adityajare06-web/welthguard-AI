"""Multi-provider free-tier AI chat service for WealthGuard."""

import base64
import json
import re
from typing import List, Dict, Optional, Any
import httpx

from app.core.config import settings


SYSTEM_PROMPT = """You are WealthGuard AI Analyst, a friendly and clear personal finance assistant for Indian and global investors.
Guidelines:
- Explain things in simple, everyday language so anyone can understand. If you use a financial term (like P/E, LTCG, or Debt/EBITDA), briefly explain what it means in plain words.
- Start with a quick 1-2 sentence "Bottom Line" summary.
- Use short sections and clean bullet points (-) with concise takeaways.
- Do NOT use Markdown tables (| col | col |) or HTML tags like <br>.
- Use INR (₹) formatting where relevant, and include a brief note to consider personal risk tolerance."""


def _is_valid_key(key: Optional[str]) -> bool:
    return bool(key and key.strip() and not key.strip().startswith("your-"))


async def _call_openai_compatible(
    url: str,
    model: str,
    messages: List[Dict[str, str]],
    api_key: Optional[str] = None,
    extra_headers: Optional[Dict[str, str]] = None,
    timeout: float = 25.0,
) -> Optional[str]:
    headers = {"Content-Type": "application/json"}
    if api_key:
        headers["Authorization"] = f"Bearer {api_key}"
    if extra_headers:
        headers.update(extra_headers)

    payload = {
        "model": model,
        "messages": messages,
        "temperature": 0.6,
        "max_tokens": 1024,
    }

    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(url, json=payload, headers=headers)
        if resp.status_code == 200:
            data = resp.json()
            choices = data.get("choices") or []
            if choices:
                content = choices[0].get("message", {}).get("content", "")
                if content and content.strip():
                    return content.strip()
    return None


async def _call_gemini(
    api_key: str,
    system_prompt: str,
    history: List[Dict[str, str]],
    timeout: float = 25.0,
) -> Optional[str]:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key={api_key}"
    contents = []
    for msg in history:
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg["content"]}]})

    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.6, "maxOutputTokens": 1024},
    }

    async with httpx.AsyncClient(timeout=timeout) as client:
        resp = await client.post(url, json=payload)
        if resp.status_code == 200:
            data = resp.json()
            candidates = data.get("candidates") or []
            if candidates:
                parts = candidates[0].get("content", {}).get("parts") or []
                if parts:
                    text = parts[0].get("text", "")
                    if text and text.strip():
                        return text.strip()
    return None


async def generate_llm_response(
    user_message: str,
    history: Optional[List[Dict[str, str]]] = None,
    financial_context: str = "",
) -> Optional[str]:
    """Generate a response using the strongest available free LLM provider."""
    system_content = SYSTEM_PROMPT
    if financial_context:
        system_content += f"\n\nLive WealthGuard Data Context:\n{financial_context}"

    recent_history = (history or [])[-10:]
    messages: List[Dict[str, str]] = [{"role": "system", "content": system_content}]
    for item in recent_history:
        role = item.get("role", "user")
        content = item.get("content", "")
        if role in ("user", "assistant") and content:
            messages.append({"role": role, "content": content})

    if not messages or messages[-1].get("content") != user_message:
        messages.append({"role": "user", "content": user_message})

    # 1. Groq Free Tier (GPT-OSS 120B / 20B)
    if _is_valid_key(settings.GROQ_API_KEY):
        for groq_model in ("openai/gpt-oss-120b", "openai/gpt-oss-20b"):
            try:
                reply = await _call_openai_compatible(
                    url="https://api.groq.com/openai/v1/chat/completions",
                    model=groq_model,
                    messages=messages,
                    api_key=settings.GROQ_API_KEY,
                )
                if reply:
                    return reply
            except Exception:
                continue

    # 2. Google Gemini Free Tier (Gemini 3.8 Flash)
    if _is_valid_key(settings.GEMINI_API_KEY):
        try:
            reply = await _call_gemini(
                api_key=settings.GEMINI_API_KEY,
                system_prompt=system_content,
                history=[m for m in messages if m["role"] != "system"],
            )
            if reply:
                return reply
        except Exception:
            pass

    # 3. OpenRouter Free Tier (Llama 3.3 70B Instruct Free)
    if _is_valid_key(settings.OPENROUTER_API_KEY):
        try:
            reply = await _call_openai_compatible(
                url="https://openrouter.ai/api/v1/chat/completions",
                model="meta-llama/llama-3.3-70b-instruct:free",
                messages=messages,
                api_key=settings.OPENROUTER_API_KEY,
                extra_headers={"HTTP-Referer": "http://localhost:5173", "X-Title": "WealthGuard"},
            )
            if reply:
                return reply
        except Exception:
            pass

    # 4. Zero-key free fallback (Pollinations OpenAI-compatible endpoint)
    try:
        reply = await _call_openai_compatible(
            url="https://text.pollinations.ai/openai",
            model="openai",
            messages=messages,
            timeout=20.0,
        )
        if reply:
            return reply
    except Exception:
        pass

    return None


async def extract_holdings_from_image(
    image_bytes: bytes,
    mime_type: str = "image/png",
) -> List[Dict[str, Any]]:
    """Extract stock/ETF/mutual fund holdings from a broker screenshot using Gemini Vision."""
    if not _is_valid_key(settings.GEMINI_API_KEY):
        raise ValueError("GEMINI_API_KEY is required for screenshot parsing.")

    b64_data = base64.b64encode(image_bytes).decode("utf-8")
    prompt = (
        "You are a financial data extractor. Extract ALL stock, ETF, or mutual fund holdings visible in this broker screenshot "
        "(e.g. Angel One, Zerodha, Groww, Upstox).\n"
        "Return ONLY a valid JSON array (no markdown fences, no commentary) where each item has:\n"
        '- "asset_symbol": uppercase ticker symbol (e.g. "AONEGOLD", "TATAGOLD", "RELIANCE")\n'
        '- "asset_name": company/fund name if visible, otherwise same as asset_symbol\n'
        '- "asset_type": one of "stock", "etf", "mutual_fund"\n'
        '- "quantity": number (e.g. 7)\n'
        '- "avg_buy_price": number (ATP / Avg price in INR, e.g. 11.70)\n'
        '- "current_price": number or null (LTP in INR if visible, e.g. 11.66)\n'
        "If no holdings are visible, return []."
    )

    last_error = "Vision API unavailable"
    for vision_model in ("gemini-flash-latest", "gemini-3.5-flash", "gemini-3.5-flash-lite", "gemini-3.8-flash"):
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{vision_model}:generateContent?key={settings.GEMINI_API_KEY}"
        payload = {
            "contents": [
                {
                    "role": "user",
                    "parts": [
                        {"text": prompt},
                        {"inlineData": {"mimeType": mime_type, "data": b64_data}},
                    ],
                }
            ],
            "generationConfig": {"temperature": 0.1, "maxOutputTokens": 2048},
        }

        try:
            async with httpx.AsyncClient(timeout=18.0) as client:
                resp = await client.post(url, json=payload)
                if resp.status_code == 200:
                    data = resp.json()
                    candidates = data.get("candidates") or []
                    if not candidates:
                        return []
                    parts = candidates[0].get("content", {}).get("parts") or []
                    raw_text = "".join(p.get("text", "") for p in parts).strip()
                    break
                last_error = f"Vision API error ({resp.status_code}): {resp.text[:200]}"
        except httpx.HTTPError as exc:
            last_error = f"Vision API timeout/network error on {vision_model}: {exc}"
    else:
        raise ValueError(last_error)

    raw_text = re.sub(r"^```(?:json)?\s*", "", raw_text)
    raw_text = re.sub(r"\s*```$", "", raw_text)
    parsed = json.loads(raw_text)
    if not isinstance(parsed, list):
        return []

    cleaned: List[Dict[str, Any]] = []
    for item in parsed:
        if not isinstance(item, dict):
            continue
        sym = str(item.get("asset_symbol") or "").strip().upper()
        qty = item.get("quantity")
        atp = item.get("avg_buy_price")
        if not sym or qty is None or atp is None:
            continue
        cleaned.append({
            "asset_symbol": sym[:20],
            "asset_name": str(item.get("asset_name") or sym).strip()[:200],
            "asset_type": str(item.get("asset_type") or "stock").lower(),
            "quantity": float(qty),
            "avg_buy_price": float(atp),
            "current_price": float(item["current_price"]) if item.get("current_price") is not None else None,
        })
    return cleaned
