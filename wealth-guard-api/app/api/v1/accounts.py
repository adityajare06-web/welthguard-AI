"""Connected Accounts & Auto-Sync API routes (Salary, Savings, Indian Demat, Crypto)."""

import asyncio
import csv
import io
import json
import re
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, File, Form, UploadFile, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user, PaginationParams, PaginatedResponse
from app.core.cache import cache_get, cache_set, cache_delete, cache_delete_prefix
from app.core.config import settings
from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
from app.models.portfolio import Asset, AssetExchange, AssetType, Holding, Portfolio
from app.models.transaction import (
    Account,
    AccountType,
    Transaction,
    TransactionCategory,
    TransactionType,
)
from app.models.user import User
from app.schemas.transaction import AccountCreate, AccountResponse

router = APIRouter(prefix="/accounts", tags=["Accounts"])


class CryptoSyncRequest(BaseModel):
    blockchain: Optional[str] = None
    wallet_address: Optional[str] = None


class StatementImportRequest(BaseModel):
    raw_text: str = Field(..., min_length=3)


class RecurringTriggerRequest(BaseModel):
    amount: Optional[Decimal] = Field(None, gt=0)
    type: Optional[TransactionType] = None
    category: Optional[TransactionCategory] = None
    description: Optional[str] = None


def _parse_meta(notes: Optional[str]) -> Dict[str, Any]:
    if not notes:
        return {}
    try:
        parsed = json.loads(notes)
        return parsed if isinstance(parsed, dict) else {}
    except Exception:
        return {}


def _auto_categorize(description: str, tx_type: TransactionType) -> TransactionCategory:
    text = description.lower()
    if tx_type == TransactionType.INCOME:
        if any(k in text for k in ("salary", "payroll", "wages", "stipend", "ctc")):
            return TransactionCategory.SALARY
        if any(k in text for k in ("dividend", "div ")):
            return TransactionCategory.DIVIDENDS
        if any(k in text for k in ("interest", "int.", "fd ")):
            return TransactionCategory.INTEREST
        if any(k in text for k in ("freelance", "consulting", "invoice")):
            return TransactionCategory.FREELANCE
        return TransactionCategory.OTHER_INCOME

    if any(k in text for k in ("swiggy", "zomato", "food", "cafe", "restaurant", "blinkit", "zepto", "grocery")):
        return TransactionCategory.FOOD
    if any(k in text for k in ("rent", "maintenance", "housing", "society", "flat")):
        return TransactionCategory.HOUSING
    if any(k in text for k in ("uber", "ola", "metro", "petrol", "fuel", "irctc", "flight")):
        return TransactionCategory.TRANSPORTATION
    if any(k in text for k in ("electricity", "water", "airtel", "jio", "broadband", "gas", "bill")):
        return TransactionCategory.UTILITIES
    if any(k in text for k in ("netflix", "spotify", "prime", "youtube", "subscription")):
        return TransactionCategory.SUBSCRIPTIONS
    if any(k in text for k in ("amazon", "flipkart", "myntra", "mall", "shopping")):
        return TransactionCategory.SHOPPING
    if any(k in text for k in ("apollo", "pharma", "hospital", "clinic", "med")):
        return TransactionCategory.HEALTHCARE
    return TransactionCategory.OTHER_EXPENSE


def _parse_date_safe(val: str) -> date:
    cleaned = re.sub(r"\s+", " ", val.strip().replace("'", ""))
    for fmt in (
        "%Y-%m-%d",
        "%d-%m-%Y",
        "%d/%m/%Y",
        "%d-%m-%y",
        "%d/%m/%y",
        "%m/%d/%Y",
        "%d %b %Y",
        "%d %b %y",
        "%d %b, %Y",
        "%b %d, %Y",
        "%b %d %Y",
        "%d-%b-%Y",
        "%d-%b-%y",
        "%d %B %Y",
        "%d %B %y",
        "%d %B, %Y",
    ):
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    return date.today()


def _parse_num(val: Any) -> Decimal:
    if val is None:
        return Decimal("0")
    s = re.sub(r"[^\d.\-]", "", str(val).replace(",", ""))
    if not s or s in ("-", "."):
        return Decimal("0")
    try:
        return Decimal(s)
    except Exception:
        return Decimal("0")


@router.get("", response_model=PaginatedResponse[AccountResponse])
async def list_connected_accounts(
    pagination: PaginationParams = Depends(),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    cache_key = f"accounts:list:{current_user.id}:{pagination.page}:{pagination.page_size}"
    cached = await cache_get(cache_key)
    if cached is not None:
        return cached

    base_q = select(Account).where(Account.user_id == current_user.id).order_by(Account.created_at.desc())
    total = await db.scalar(select(func.count()).select_from(base_q.subquery())) or 0
    result = await db.execute(base_q.offset(pagination.offset).limit(pagination.limit))
    items = [a.to_dict() for a in result.scalars().all()]
    payload = PaginatedResponse.create(items=items, total=total, params=pagination).model_dump(mode="json")
    await cache_set(cache_key, payload, ttl=60)
    return payload


@router.post("", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_connected_account(
    payload: AccountCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    account = Account(
        user_id=current_user.id,
        name=payload.name,
        type=payload.type,
        balance=payload.initial_balance or Decimal("0"),
        currency=payload.currency or "INR",
        institution=payload.institution,
        account_number=payload.account_number_masked or None,
        ifsc_code=payload.ifsc_code,
        sync_enabled=payload.sync_enabled,
        notes=payload.notes,
    )
    db.add(account)
    await db.commit()
    await db.refresh(account)
    await cache_delete_prefix(f"accounts:list:{current_user.id}:")
    await cache_delete(f"networth:breakdown:{current_user.id}")
    return account.to_dict()


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_connected_account(
    account_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))
    await db.delete(account)
    await db.commit()
    await cache_delete_prefix(f"accounts:list:{current_user.id}:")
    await cache_delete(f"networth:breakdown:{current_user.id}")


@router.post("/{account_id}/sync-crypto")
async def sync_crypto_account(
    account_id: UUID,
    payload: CryptoSyncRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Fetch live on-chain balance for BTC, ETH, Polygon, or Solana public wallet addresses."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    meta = _parse_meta(account.notes)
    chain = (payload.blockchain or meta.get("blockchain") or "ethereum").lower()
    address = (payload.wallet_address or meta.get("wallet_address") or account.account_number or "").strip()
    if not address:
        raise ValidationError("Please provide a public wallet address to sync.")

    coin_map = {
        "bitcoin": ("bitcoin", "BTC"),
        "btc": ("bitcoin", "BTC"),
        "ethereum": ("ethereum", "ETH"),
        "eth": ("ethereum", "ETH"),
        "polygon": ("matic-network", "POL"),
        "matic": ("matic-network", "POL"),
        "solana": ("solana", "SOL"),
        "sol": ("solana", "SOL"),
    }
    if chain not in coin_map:
        raise ValidationError(f"Unsupported blockchain: {chain}. Use bitcoin, ethereum, polygon, or solana.")

    cg_id, symbol = coin_map[chain]
    native_balance = Decimal("0")

    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            if cg_id == "bitcoin":
                r = await client.get(f"https://blockchain.info/q/addressbalance/{address}")
                r.raise_for_status()
                native_balance = Decimal(r.text.strip()) / Decimal("100000000")
            elif cg_id == "ethereum":
                r = await client.post(
                    "https://eth.llamarpc.com",
                    json={"jsonrpc": "2.0", "method": "eth_getBalance", "params": [address, "latest"], "id": 1},
                )
                r.raise_for_status()
                hex_wei = r.json().get("result", "0x0")
                native_balance = Decimal(int(hex_wei, 16)) / Decimal("1000000000000000000")
            elif cg_id == "matic-network":
                r = await client.post(
                    "https://polygon-rpc.com",
                    json={"jsonrpc": "2.0", "method": "eth_getBalance", "params": [address, "latest"], "id": 1},
                )
                r.raise_for_status()
                hex_wei = r.json().get("result", "0x0")
                native_balance = Decimal(int(hex_wei, 16)) / Decimal("1000000000000000000")
            elif cg_id == "solana":
                r = await client.post(
                    "https://api.mainnet-beta.solana.com",
                    json={"jsonrpc": "2.0", "id": 1, "method": "getBalance", "params": [address]},
                )
                r.raise_for_status()
                lamports = r.json().get("result", {}).get("value", 0)
                native_balance = Decimal(lamports) / Decimal("1000000000")

            price_res = await client.get(
                "https://api.coingecko.com/api/v3/simple/price",
                params={"ids": cg_id, "vs_currencies": "inr"},
            )
            price_res.raise_for_status()
            inr_price = Decimal(str(price_res.json().get(cg_id, {}).get("inr", 0)))
    except Exception as exc:
        account.sync_error = str(exc)[:300]
        await db.commit()
        raise ValidationError(f"On-chain sync failed: {exc}")

    inr_value = (native_balance * inr_price).quantize(Decimal("0.01"))
    meta.update({"blockchain": chain, "wallet_address": address, "native_balance": float(native_balance), "symbol": symbol})
    account.notes = json.dumps(meta)
    account.balance = inr_value
    account.sync_enabled = True
    account.sync_error = None
    account.last_synced_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(account)

    return {
        "symbol": symbol,
        "native_balance": float(native_balance),
        "inr_price": float(inr_price),
        "synced_balance": float(inr_value),
        "account": account.to_dict(),
    }


@router.post("/{account_id}/import-statement")
async def import_statement_for_account(
    account_id: UUID,
    payload: StatementImportRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Auto-import bank CSV/SMS alerts (Salary/Expenses) or Indian Demat holdings CSV."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    raw = payload.raw_text.strip()
    lines = [ln for ln in raw.splitlines() if ln.strip()]
    if not lines:
        raise ValidationError("No data rows found.")

    # Demat / Trading account -> import holdings into default portfolio
    if account.type in (AccountType.DEMAT, AccountType.TRADING):
        p_res = await db.execute(select(Portfolio).where(Portfolio.user_id == current_user.id))
        portfolio = p_res.scalars().first()
        if not portfolio:
            portfolio = Portfolio(user_id=current_user.id, name="Primary Portfolio", is_default=True)
            db.add(portfolio)
            await db.flush()

        reader = csv.DictReader(io.StringIO(raw))
        parsed_rows: List[Dict[str, Any]] = []
        if reader.fieldnames and len(reader.fieldnames) >= 2:
            for row in reader:
                norm = {str(k).strip().lower(): (v or "").strip() for k, v in row.items() if k}
                sym = (
                    norm.get("symbol")
                    or norm.get("instrument")
                    or norm.get("stock")
                    or norm.get("tradingsymbol")
                    or norm.get("scrip")
                    or norm.get("scheme")
                    or norm.get("scheme name")
                    or norm.get("fund")
                    or norm.get("fund name")
                    or ""
                ).upper()
                qty = _parse_num(norm.get("qty") or norm.get("quantity") or norm.get("shares") or norm.get("units") or 0)
                price = _parse_num(
                    norm.get("avg_price")
                    or norm.get("average price")
                    or norm.get("avg cost")
                    or norm.get("avg nav")
                    or norm.get("buy nav")
                    or norm.get("nav")
                    or norm.get("price")
                    or norm.get("ltp")
                    or 0
                )
                is_mf = bool(
                    norm.get("scheme")
                    or norm.get("scheme name")
                    or norm.get("fund")
                    or norm.get("fund name")
                    or norm.get("units")
                    or norm.get("nav")
                    or any(k in sym.lower() for k in ("fund", "elss", "flexi", "midcap", "smallcap", "liquid", "direct", "growth"))
                )
                if sym and qty > 0 and price > 0:
                    parsed_rows.append({"symbol": sym[:50], "name": sym[:255], "quantity": qty, "price": price, "is_mf": is_mf})

        if not parsed_rows:
            for ln in lines:
                parts = [p.strip() for p in re.split(r"[,|\t]+", ln) if p.strip()]
                if len(parts) >= 3 and re.match(r"^[A-Za-z0-9.\-_&]+$", parts[0]):
                    qty = _parse_num(parts[1])
                    price = _parse_num(parts[2])
                    if qty > 0 and price > 0:
                        parsed_rows.append({"symbol": parts[0].upper(), "quantity": qty, "price": price})

        if not parsed_rows:
            raise ValidationError("Could not detect holdings. Use CSV with Symbol, Quantity, Price columns.")

        # Batch-prefetch existing Assets in 1 query (eliminates N+1)
        syms = list({item["symbol"] for item in parsed_rows})
        existing_assets = (await db.execute(select(Asset).where(Asset.symbol.in_(syms)))).scalars().all()
        assets_by_sym = {a.symbol: a for a in existing_assets}

        total_added_val = Decimal("0")
        for item in parsed_rows:
            sym = item["symbol"]
            asset = assets_by_sym.get(sym)
            if not asset:
                asset = Asset(
                    symbol=sym,
                    name=item.get("name", sym),
                    type=AssetType.MUTUAL_FUND if item.get("is_mf") else AssetType.STOCK,
                    exchange=AssetExchange.AMFI if item.get("is_mf") else AssetExchange.NSE,
                    currency="INR",
                    current_price=item["price"],
                )
                db.add(asset)
                await db.flush()
                assets_by_sym[sym] = asset

            invested = (item["quantity"] * item["price"]).quantize(Decimal("0.01"))
            holding = Holding(
                portfolio_id=portfolio.id,
                asset_id=asset.id,
                quantity=item["quantity"],
                avg_buy_price=item["price"],
                total_invested=invested,
                current_price=item["price"],
                current_value=invested,
                unrealized_pnl=Decimal("0"),
                unrealized_pnl_pct=Decimal("0"),
                platform=(account.institution or account.name).lower(),
            )
            db.add(holding)
            total_added_val += invested

        account.balance = (account.balance or Decimal("0")) + total_added_val
        account.last_synced_at = datetime.now(timezone.utc)
        await db.commit()
        await db.refresh(account)
        return {
            "mode": "holdings",
            "imported_count": len(parsed_rows),
            "net_change": float(total_added_val),
            "account": account.to_dict(),
        }

    # Bank / Salary / Savings / Credit Card -> import transactions
    imported = 0
    net_delta = Decimal("0")
    reader = csv.DictReader(io.StringIO(raw))

    if reader.fieldnames and any(
        any(k in str(f).lower() for k in ("date", "narration", "description", "particulars", "amount", "debit", "credit"))
        for f in reader.fieldnames
    ):
        for row in reader:
            norm = {str(k).strip().lower(): (v or "").strip() for k, v in row.items() if k}
            desc = (
                norm.get("description")
                or norm.get("narration")
                or norm.get("particulars")
                or norm.get("remarks")
                or "Bank Entry"
            )
            tx_date = _parse_date_safe(norm.get("date") or norm.get("txn date") or "")
            credit = _parse_num(norm.get("credit") or norm.get("deposit") or norm.get("cr") or 0)
            debit = _parse_num(norm.get("debit") or norm.get("withdrawal") or norm.get("dr") or 0)
            amt = _parse_num(norm.get("amount") or 0)
            raw_type = (norm.get("type") or "").lower()

            if credit > 0:
                tx_type = TransactionType.INCOME
                final_amt = credit
            elif debit > 0:
                tx_type = TransactionType.EXPENSE
                final_amt = debit
            elif amt != 0:
                if "cr" in raw_type or "inc" in raw_type or amt > 0 and "salary" in desc.lower():
                    tx_type = TransactionType.INCOME
                else:
                    tx_type = TransactionType.INCOME if "credit" in raw_type else TransactionType.EXPENSE
                final_amt = abs(amt)
            else:
                continue

            tx = Transaction(
                user_id=current_user.id,
                account_id=account.id,
                amount=final_amt,
                currency=account.currency,
                type=tx_type,
                category=_auto_categorize(desc, tx_type),
                description=desc[:200],
                date=tx_date,
            )
            db.add(tx)
            imported += 1
            net_delta += final_amt if tx_type == TransactionType.INCOME else -final_amt
    else:
        # Parse bank alert / SMS lines e.g. "Credited INR 85000 Salary" or "Debited Rs 450 Swiggy"
        for ln in lines:
            m = re.search(r"(?:inr|rs\.?|₹)\s*([\d,]+(?:\.\d+)?)", ln, re.IGNORECASE)
            if not m:
                m = re.search(r"([\d,]+(?:\.\d+)?)", ln)
            if not m:
                continue
            final_amt = _parse_num(m.group(1))
            if final_amt <= 0:
                continue
            is_credit = bool(re.search(r"\b(credited|received|salary|refund|deposit|cr)\b", ln, re.IGNORECASE))
            tx_type = TransactionType.INCOME if is_credit else TransactionType.EXPENSE
            tx = Transaction(
                user_id=current_user.id,
                account_id=account.id,
                amount=final_amt,
                currency=account.currency,
                type=tx_type,
                category=_auto_categorize(ln, tx_type),
                description=ln[:200],
                date=date.today(),
            )
            db.add(tx)
            imported += 1
            net_delta += final_amt if is_credit else -final_amt

    if imported == 0:
        raise ValidationError("No valid transactions detected in the statement or alert text.")

    account.balance = (account.balance or Decimal("0")) + net_delta
    account.last_synced_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(account)

    return {
        "mode": "transactions",
        "imported_count": imported,
        "net_change": float(net_delta),
        "account": account.to_dict(),
    }


@router.post("/{account_id}/run-recurring")
async def trigger_recurring_entry(
    account_id: UUID,
    payload: RecurringTriggerRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Post a recurring salary credit or scheduled expense for an account."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    meta = _parse_meta(account.notes)
    amount = payload.amount or _parse_num(meta.get("auto_amount") or 0)
    if amount <= 0:
        raise ValidationError("Please configure a recurring amount greater than 0.")

    tx_type = payload.type or (
        TransactionType.INCOME if account.type == AccountType.SALARY else TransactionType.EXPENSE
    )
    category = payload.category or (
        TransactionCategory.SALARY if account.type == AccountType.SALARY else TransactionCategory.OTHER_EXPENSE
    )
    description = payload.description or (
        f"Monthly Salary Credit — {account.institution or account.name}"
        if tx_type == TransactionType.INCOME
        else f"Scheduled Auto-Debit — {account.name}"
    )

    tx = Transaction(
        user_id=current_user.id,
        account_id=account.id,
        amount=amount,
        currency=account.currency,
        type=tx_type,
        category=category,
        description=description,
        date=date.today(),
    )
    db.add(tx)
    account.balance = (account.balance or Decimal("0")) + (amount if tx_type == TransactionType.INCOME else -amount)
    account.last_synced_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(account)

    return {"transaction_amount": float(amount), "type": tx_type.value, "account": account.to_dict()}


class AngelOneSyncRequest(BaseModel):
    api_key: str = Field(..., min_length=4)
    client_code: str = Field(..., min_length=2)
    pin: str = Field(..., min_length=4, max_length=12)
    totp: str = Field(..., min_length=6, max_length=8)


class BrokerTokenSyncRequest(BaseModel):
    broker: str = Field(..., pattern="^(dhan|upstox)$")
    access_token: str = Field(..., min_length=10)


async def _upsert_demat_holdings(
    db: AsyncSession,
    current_user: User,
    account: Account,
    platform_key: str,
    rows: List[Dict[str, Any]],
) -> Dict[str, Any]:
    """Upsert live broker holdings into the user's default portfolio."""
    p_res = await db.execute(select(Portfolio).where(Portfolio.user_id == current_user.id))
    portfolio = p_res.scalars().first()
    if not portfolio:
        portfolio = Portfolio(user_id=current_user.id, name="Primary Portfolio", is_default=True)
        db.add(portfolio)
        await db.flush()

    total_value = Decimal("0")
    total_invested = Decimal("0")

    # Batch-prefetch existing Assets & Holdings (eliminates N+1 queries)
    all_syms = list({str(r["symbol"]).strip().upper() for r in rows if r.get("symbol")})
    assets_by_sym: Dict[str, Asset] = {}
    if all_syms:
        a_rows = (await db.execute(select(Asset).where(Asset.symbol.in_(all_syms)))).scalars().all()
        assets_by_sym = {a.symbol: a for a in a_rows}

    existing_holdings = (
        await db.execute(
            select(Holding).where(
                Holding.portfolio_id == portfolio.id,
                Holding.platform == platform_key,
            )
        )
    ).scalars().all()
    holdings_by_asset_id = {h.asset_id: h for h in existing_holdings}

    for row in rows:
        sym = str(row["symbol"]).strip().upper()
        qty = Decimal(str(row["quantity"]))
        avg_price = Decimal(str(row["avg_price"]))
        ltp = Decimal(str(row.get("ltp") or avg_price))
        if not sym or qty <= 0:
            continue

        asset = assets_by_sym.get(sym)
        if not asset:
            exch = AssetExchange.BSE if str(row.get("exchange", "")).upper() == "BSE" else AssetExchange.NSE
            asset = Asset(
                symbol=sym,
                name=sym,
                type=AssetType.STOCK,
                exchange=exch,
                currency="INR",
                current_price=ltp,
            )
            db.add(asset)
            await db.flush()
            assets_by_sym[sym] = asset
        else:
            asset.current_price = ltp
            asset.price_updated_at = datetime.now(timezone.utc)

        invested = (qty * avg_price).quantize(Decimal("0.01"))
        curr_val = (qty * ltp).quantize(Decimal("0.01"))
        pnl = (curr_val - invested).quantize(Decimal("0.01"))
        pnl_pct = ((pnl / invested) * Decimal("100")).quantize(Decimal("0.01")) if invested > 0 else Decimal("0")

        holding = holdings_by_asset_id.get(asset.id)
        if holding:
            holding.quantity = qty
            holding.avg_buy_price = avg_price
            holding.total_invested = invested
            holding.current_price = ltp
            holding.current_value = curr_val
            holding.unrealized_pnl = pnl
            holding.unrealized_pnl_pct = pnl_pct
            holding.price_updated_at = datetime.now(timezone.utc)
        else:
            holding = Holding(
                portfolio_id=portfolio.id,
                asset_id=asset.id,
                quantity=qty,
                avg_buy_price=avg_price,
                total_invested=invested,
                current_price=ltp,
                current_value=curr_val,
                unrealized_pnl=pnl,
                unrealized_pnl_pct=pnl_pct,
                platform=platform_key,
                price_updated_at=datetime.now(timezone.utc),
            )
            db.add(holding)

        total_value += curr_val
        total_invested += invested

    account.balance = total_value
    account.sync_enabled = True
    account.sync_error = None
    account.last_synced_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(account)

    return {
        "synced_count": len(rows),
        "total_value": float(total_value),
        "total_invested": float(total_invested),
        "total_pnl": float(total_value - total_invested),
        "account": account.to_dict(),
    }


@router.post("/{account_id}/sync-angelone")
async def sync_angel_one_holdings(
    account_id: UUID,
    payload: AngelOneSyncRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Connect Angel One SmartAPI and pull live Demat holdings directly."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": "127.0.0.1",
        "X-ClientPublicIP": "127.0.0.1",
        "X-MACAddress": "00:00:00:00:00:00",
        "X-PrivateKey": payload.api_key.strip(),
    }

    try:
        async with httpx.AsyncClient(timeout=18.0) as client:
            login_res = await client.post(
                "https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword",
                headers=headers,
                json={
                    "clientcode": payload.client_code.strip(),
                    "password": payload.pin.strip(),
                    "totp": payload.totp.strip(),
                },
            )
            login_json = login_res.json()
            if not login_json.get("status"):
                raise ValidationError(login_json.get("message") or "Angel One SmartAPI login failed.")

            jwt_token = (login_json.get("data") or {}).get("jwtToken")
            if not jwt_token:
                raise ValidationError("Angel One SmartAPI did not return a session token.")

            auth_headers = {**headers, "Authorization": f"Bearer {jwt_token}"}
            hold_res = await client.get(
                "https://apiconnect.angelone.in/rest/secure/angelbroking/portfolio/v1/getAllHolding",
                headers=auth_headers,
            )
            hold_json = hold_res.json()
            if not hold_json.get("status"):
                hold_res = await client.get(
                    "https://apiconnect.angelone.in/rest/secure/angelbroking/portfolio/v1/getHolding",
                    headers=auth_headers,
                )
                hold_json = hold_res.json()
                if not hold_json.get("status"):
                    raise ValidationError(hold_json.get("message") or "Could not fetch Angel One holdings.")

            raw_data = hold_json.get("data")
            raw_holdings = raw_data.get("holdings", []) if isinstance(raw_data, dict) else (raw_data or [])
    except ValidationError as ve:
        account.sync_error = str(ve.detail)[:300]
        await db.commit()
        raise
    except Exception as exc:
        account.sync_error = str(exc)[:300]
        await db.commit()
        raise ValidationError(f"Angel One SmartAPI error: {exc}")

    parsed: List[Dict[str, Any]] = []
    for h in raw_holdings:
        qty = _parse_num(h.get("quantity") or h.get("realisedquantity") or 0)
        if qty <= 0:
            continue
        sym = str(h.get("tradingsymbol") or "").replace("-EQ", "").strip().upper()
        avg_price = _parse_num(h.get("averageprice") or 0)
        ltp = _parse_num(h.get("ltp") or avg_price)
        if sym:
            parsed.append({
                "symbol": sym,
                "quantity": qty,
                "avg_price": avg_price,
                "ltp": ltp,
                "exchange": h.get("exchange", "NSE"),
            })

    meta = _parse_meta(account.notes)
    meta.update({"broker": "angel_one", "client_code": payload.client_code.strip()})
    account.notes = json.dumps(meta)
    if not account.account_number:
        account.account_number = payload.client_code.strip()

    return await _upsert_demat_holdings(db, current_user, account, "angel_one", parsed)


@router.post("/{account_id}/sync-broker-token")
async def sync_broker_token_holdings(
    account_id: UUID,
    payload: BrokerTokenSyncRequest,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Pull live Demat holdings using a Dhan or Upstox read-only access token."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    broker = payload.broker.lower()
    token = payload.access_token.strip()
    parsed: List[Dict[str, Any]] = []

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if broker == "dhan":
                res = await client.get(
                    "https://api.dhan.co/v2/holdings",
                    headers={"access-token": token, "Content-Type": "application/json"},
                )
                res.raise_for_status()
                items = res.json() if isinstance(res.json(), list) else res.json().get("data", [])
                for h in items:
                    qty = _parse_num(h.get("totalQty") or h.get("availableQty") or 0)
                    sym = str(h.get("tradingSymbol") or "").replace("-EQ", "").strip().upper()
                    avg_price = _parse_num(h.get("avgCostPrice") or 0)
                    if sym and qty > 0:
                        parsed.append({"symbol": sym, "quantity": qty, "avg_price": avg_price, "ltp": avg_price, "exchange": h.get("exchange", "NSE")})
            else:
                res = await client.get(
                    "https://api.upstox.com/v2/portfolio/long-term-holdings",
                    headers={"Authorization": f"Bearer {token}", "Accept": "application/json"},
                )
                res.raise_for_status()
                items = (res.json() or {}).get("data", [])
                for h in items:
                    qty = _parse_num(h.get("quantity") or 0)
                    sym = str(h.get("trading_symbol") or h.get("tradingsymbol") or "").strip().upper()
                    avg_price = _parse_num(h.get("average_price") or 0)
                    ltp = _parse_num(h.get("last_price") or avg_price)
                    if sym and qty > 0:
                        parsed.append({"symbol": sym, "quantity": qty, "avg_price": avg_price, "ltp": ltp, "exchange": h.get("exchange", "NSE")})
    except Exception as exc:
        account.sync_error = str(exc)[:300]
        await db.commit()
        raise ValidationError(f"{broker.title()} API sync failed: {exc}")

    return await _upsert_demat_holdings(db, current_user, account, broker, parsed)


def _chunk_text_by_lines(text: str, max_chars: int = 12000, max_chunks: int = 4) -> List[str]:
    """Split extracted PDF text into line-aligned chunks so multi-page statements are not truncated."""
    chunks: List[str] = []
    current: List[str] = []
    current_len = 0
    for line in text.splitlines():
        if current and current_len + len(line) + 1 > max_chars:
            chunks.append("\n".join(current))
            if len(chunks) >= max_chunks:
                return chunks
            current = [line]
            current_len = len(line) + 1
        else:
            current.append(line)
            current_len += len(line) + 1
    if current and len(chunks) < max_chunks:
        chunks.append("\n".join(current))
    return chunks


def _extract_bank_rows_from_pdf_text(full_text: str) -> List[Dict[str, Any]]:
    """Deterministic regex parser for Indian bank/Slice PDF statements supporting multi-line rows."""
    skip_phrases = (
        "opening balance",
        "closing balance",
        "total credits",
        "total debits",
        "interest earned",
        "statement period",
        "available balance",
        "generated on",
        "need help?",
        "contact our support",
        "slice small finance bank",
        "customer id",
        "ckyc number",
        "a/c number",
        "alternate ifsc",
        "ifsc",
        "micr",
        "branch",
        "nominee",
        "address",
        "opening date",
        "date details ref",
    )
    date_re = re.compile(
        r"(\d{4}-\d{2}-\d{2}|\d{1,2}[-/ ]\w{3,9}[-/ ,']+\d{2,4}|\b[A-Za-z]{3}\s+\d{1,2},?\s+\d{4}\b|\d{1,2}[-/]\d{1,2}[-/]\d{2,4})"
    )
    page_num_re = re.compile(r"^\d+/\d+$")
    date_range_re = re.compile(
        r"^\d{1,2}\s+\w{3}\s+'?\d{2,4}\s*[-–]\s*\d{1,2}\s+\w{3}\s+'?\d{2,4}$",
        re.IGNORECASE,
    )
    has_rupee = bool(re.search(r"(?:₹|inr|rs\.?)", full_text, re.IGNORECASE))

    # When statement uses currency symbols (Slice, HDFC, etc.), require currency symbol so phone/UPI IDs never match
    currency_amt_re = re.compile(
        r"([+-])?\s*(?:₹|inr|rs\.?)\s*([+-])?\s*([\d,]+(?:\.\d{1,2})?)\s*(cr|dr|credited|debited)?\b",
        re.IGNORECASE,
    )
    fallback_amt_re = re.compile(
        r"(?:^|\s)([+-])?\s*([\d,]+\.\d{2}|\d{1,3}(?:,\d{2,3})+)\s*(cr|dr|credited|debited)?(?=\s|$)",
        re.IGNORECASE,
    )
    debit_kw = re.compile(
        r"(?:\b(dr|debit|debited|wdl|withdrawal|paid|sent|atm|pos)\b|upi[-/]debit|account\s+transfer[-/]debit|upi/dr|imps/dr|neft/dr)",
        re.IGNORECASE,
    )
    credit_kw = re.compile(
        r"(?:\b(cr|credit(?!\s*card)|credited|salary|refund|deposit|received|cashback|interest)\b|upi[-/]credit|interest\s+cr\.?|upi/cr|imps/cr|neft/cr)",
        re.IGNORECASE,
    )

    tx_rows: List[Dict[str, Any]] = []
    current_date: Optional[date] = None
    desc_parts: List[str] = []

    for ln in full_text.splitlines():
        clean = re.sub(r"\s+", " ", ln).strip()
        if not clean:
            continue
        low = clean.lower()
        if (
            any(skip in low for skip in skip_phrases)
            or page_num_re.match(clean)
            or date_range_re.match(clean)
            or "+91-" in clean
            or low in ("+ + - =", "account savings")
        ):
            continue

        date_m = date_re.match(clean)
        line_without_date = clean
        if date_m:
            current_date = _parse_date_safe(date_m.group(1))
            line_without_date = clean[date_m.end():].strip()
            desc_parts = []

        amt_m = currency_amt_re.search(line_without_date)
        if not amt_m and not has_rupee:
            amt_m = fallback_amt_re.search(line_without_date)

        if not amt_m:
            if current_date is not None and line_without_date and not line_without_date.isdigit():
                desc_parts.append(line_without_date)
            continue

        if current_date is None:
            continue

        if amt_m.re is currency_amt_re:
            sign = amt_m.group(1) or amt_m.group(2) or ""
            num_str = amt_m.group(3) or ""
            tag = (amt_m.group(4) or "").lower()
        else:
            sign = amt_m.group(1) or ""
            num_str = amt_m.group(2) or ""
            tag = (amt_m.group(3) or "").lower()

        amt = abs(_parse_num(num_str)).quantize(Decimal("0.01"))
        if amt <= 0 or amt > Decimal("100000000000"):
            continue

        # Strip trailing ref no + amount + balance from description
        before_amt = line_without_date[:amt_m.start()].strip()
        before_amt = re.sub(r"\b\d{12,}\b\s*$", "", before_amt).strip()
        if before_amt:
            desc_parts.append(before_amt)

        full_desc = " ".join(desc_parts).strip() or "Bank Entry"

        if sign == "-" or tag in ("dr", "debited"):
            tx_type = TransactionType.EXPENSE
        elif sign == "+" or tag in ("cr", "credited"):
            tx_type = TransactionType.INCOME
        elif debit_kw.search(full_desc) and not credit_kw.search(full_desc):
            tx_type = TransactionType.EXPENSE
        elif credit_kw.search(full_desc):
            tx_type = TransactionType.INCOME
        else:
            tx_type = TransactionType.EXPENSE

        tx_rows.append({
            "date": current_date,
            "description": full_desc[:200],
            "amount": amt,
            "type": tx_type,
        })
        desc_parts = []

    return tx_rows


@router.post("/{account_id}/import-pdf")
async def import_pdf_statement(
    account_id: UUID,
    file: UploadFile = File(...),
    password: Optional[str] = Form(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Extract transactions or holdings from an uploaded PDF bank/Demat statement."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account", str(account_id))

    if not (file.filename or "").lower().endswith(".pdf"):
        raise ValidationError("Please upload a valid .pdf file.")

    content = await file.read()
    if not content:
        raise ValidationError("Uploaded PDF file is empty.")

    try:
        from pypdf import PdfReader
    except ImportError:
        raise ValidationError("PDF parser (pypdf) is not installed on the server.")

    try:
        reader = PdfReader(io.BytesIO(content))
        if reader.is_encrypted:
            if not password:
                raise ValidationError("This PDF is password-protected. Please enter the PDF password and try again.")
            res = reader.decrypt(password.strip())
            if res == 0:
                raise ValidationError("Incorrect PDF password. Please check and try again.")
        extracted_pages = [page.extract_text() or "" for page in reader.pages]
        full_text = "\n".join(extracted_pages).strip()
    except ValidationError:
        raise
    except Exception as exc:
        raise ValidationError(f"Could not read PDF statement: {exc}")

    if not full_text:
        raise ValidationError("No selectable text found in this PDF (it may be a scanned image PDF).")

    is_demat = account.type in (AccountType.DEMAT, AccountType.TRADING)

    # 1) Try Groq AI structured extraction if GROQ_API_KEY is available
    ai_rows: List[Dict[str, Any]] = []
    if settings.GROQ_API_KEY:
        try:
            prompt = (
                (
                    "Extract stock/mutual fund holdings from this Indian Demat/CAS PDF text. "
                    "Return ONLY a JSON array of objects with keys: symbol, quantity, price, is_mf (boolean)."
                )
                if is_demat
                else (
                    "Extract ALL bank transactions (BOTH outgoing expenses/debits/withdrawals AND incoming income/credits/deposits) "
                    "from this Indian bank/Slice statement PDF text. "
                    "Return ONLY a JSON array of objects with keys: date (YYYY-MM-DD), description, amount (positive number), type ('income' or 'expense'). "
                    "Rules: "
                    "1. Outgoing money (Debit, Dr, Withdrawal, UPI payment out, transfer out, ATM, negative amounts like -450) MUST be included with type='expense' and positive amount. "
                    "2. Incoming money (Credit, Cr, Deposit, Salary, Refund, received, positive amounts like +1000) MUST be included with type='income' and positive amount. "
                    "3. Never include the running balance column as a transaction amount, and ignore opening/closing balance summary lines."
                )
            )
            chunks = [full_text[:14000]] if is_demat else _chunk_text_by_lines(full_text)
            async with httpx.AsyncClient(timeout=18.0) as client:
                async def _parse_chunk(chunk_text: str):
                    groq_res = await client.post(
                        "https://api.groq.com/openai/v1/chat/completions",
                        headers={
                            "Authorization": f"Bearer {settings.GROQ_API_KEY.strip()}",
                            "Content-Type": "application/json",
                        },
                        json={
                            "model": "llama-3.3-70b-versatile",
                            "temperature": 0.0,
                            "messages": [
                                {"role": "system", "content": "You are a strict financial parser that outputs only valid JSON arrays."},
                                {"role": "user", "content": f"{prompt}\n\nSTATEMENT TEXT:\n{chunk_text}"},
                            ],
                        },
                    )
                    if groq_res.status_code != 200:
                        return []
                    raw_content = groq_res.json()["choices"][0]["message"]["content"].strip()
                    m = re.search(r"\[.*\]", raw_content, re.DOTALL)
                    if not m:
                        return []
                    parsed_json = json.loads(m.group(0))
                    return parsed_json if isinstance(parsed_json, list) else []

                results = await asyncio.gather(
                    *[_parse_chunk(c) for c in chunks],
                    return_exceptions=True,
                )
                for r in results:
                    if isinstance(r, list):
                        ai_rows.extend(r)
        except Exception:
            ai_rows = []

    if is_demat:
        parsed_holdings: List[Dict[str, Any]] = []
        for item in ai_rows:
            sym = str(item.get("symbol") or "").strip().upper()[:50]
            qty = _parse_num(item.get("quantity") or 0)
            price = _parse_num(item.get("price") or 0)
            if sym and qty > 0 and price > 0:
                parsed_holdings.append({
                    "symbol": sym,
                    "quantity": qty,
                    "avg_price": price,
                    "ltp": price,
                    "exchange": "AMFI" if item.get("is_mf") else "NSE",
                })
        if not parsed_holdings:
            raise ValidationError("Could not detect holdings in this PDF. Try exporting a CSV from your broker.")
        res = await _upsert_demat_holdings(db, current_user, account, (account.institution or account.name).lower(), parsed_holdings)
        return {"mode": "holdings", "imported_count": res["synced_count"], "net_change": res["total_value"], "account": res["account"]}

    # Bank / Salary / Savings transactions
    tx_rows: List[Dict[str, Any]] = []
    for item in ai_rows:
        if not isinstance(item, dict):
            continue
        desc = str(item.get("description") or item.get("narration") or item.get("particulars") or "Bank Entry").strip()[:200]
        tx_date = _parse_date_safe(str(item.get("date") or ""))
        debit_val = abs(_parse_num(item.get("debit") or item.get("withdrawal") or 0))
        credit_val = abs(_parse_num(item.get("credit") or item.get("deposit") or 0))
        raw_amt = _parse_num(item.get("amount") or 0)
        raw_t = str(item.get("type") or "").strip().lower()

        if debit_val > 0:
            amt = debit_val
            tx_type = TransactionType.EXPENSE
        elif credit_val > 0:
            amt = credit_val
            tx_type = TransactionType.INCOME
        elif raw_amt != 0:
            amt = abs(raw_amt)
            if raw_amt < 0 or raw_t in ("expense", "debit", "dr", "withdrawal", "outgoing", "paid"):
                tx_type = TransactionType.EXPENSE
            elif raw_t in ("income", "credit", "cr", "deposit", "incoming", "received"):
                tx_type = TransactionType.INCOME
            else:
                tx_type = TransactionType.EXPENSE
        else:
            continue

        amt = amt.quantize(Decimal("0.01"))
        if amt <= 0 or amt > Decimal("100000000000"):
            continue
        tx_rows.append({"date": tx_date, "description": desc, "amount": amt, "type": tx_type})

    # 2) Prefer deterministic regex parser when it captures >= AI rows (avoids LLM omissions/hallucinations)
    regex_rows = _extract_bank_rows_from_pdf_text(full_text)
    if regex_rows and (not tx_rows or len(regex_rows) >= len(tx_rows)):
        tx_rows = regex_rows
    elif not any(r["type"] == TransactionType.EXPENSE for r in tx_rows):
        regex_expenses = [r for r in regex_rows if r["type"] == TransactionType.EXPENSE]
        if regex_expenses:
            tx_rows.extend(regex_expenses)

    if not tx_rows:
        raise ValidationError("Could not detect transactions in this PDF. Try downloading the CSV statement or pasting rows.")

    net_delta = Decimal("0")
    for row in tx_rows:
        tx = Transaction(
            user_id=current_user.id,
            account_id=account.id,
            amount=row["amount"],
            currency=account.currency,
            type=row["type"],
            category=_auto_categorize(row["description"], row["type"]),
            description=row["description"],
            date=row["date"],
        )
        db.add(tx)
        net_delta += row["amount"] if row["type"] == TransactionType.INCOME else -row["amount"]

    account.balance = (account.balance or Decimal("0")) + net_delta
    account.last_synced_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(account)

    return {
        "mode": "transactions",
        "imported_count": len(tx_rows),
        "net_change": float(net_delta),
        "account": account.to_dict(),
    }
