"""Connected Accounts & Auto-Sync API routes (Salary, Savings, Indian Demat, Crypto)."""

import csv
import io
import json
import re
from datetime import date, datetime, timezone
from decimal import Decimal
from typing import Any, Dict, List, Optional
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import get_current_user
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
    cleaned = val.strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%m/%d/%Y", "%d %b %Y"):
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


@router.get("", response_model=List[AccountResponse])
async def list_connected_accounts(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(
        select(Account)
        .where(Account.user_id == current_user.id)
        .order_by(Account.created_at.desc())
    )
    return [a.to_dict() for a in result.scalars().all()]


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
    return account.to_dict()


@router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_connected_account(
    account_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account not found")
    await db.delete(account)
    await db.commit()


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
        raise NotFoundError("Account not found")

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
        raise NotFoundError("Account not found")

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
                    or ""
                ).upper()
                qty = _parse_num(norm.get("qty") or norm.get("quantity") or norm.get("shares") or 0)
                price = _parse_num(
                    norm.get("avg_price")
                    or norm.get("average price")
                    or norm.get("avg cost")
                    or norm.get("price")
                    or norm.get("ltp")
                    or 0
                )
                if sym and qty > 0 and price > 0:
                    parsed_rows.append({"symbol": sym, "quantity": qty, "price": price})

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

        total_added_val = Decimal("0")
        for item in parsed_rows:
            sym = item["symbol"]
            a_res = await db.execute(select(Asset).where(Asset.symbol == sym))
            asset = a_res.scalars().first()
            if not asset:
                asset = Asset(
                    symbol=sym,
                    name=sym,
                    type=AssetType.STOCK,
                    exchange=AssetExchange.NSE,
                    currency="INR",
                    current_price=item["price"],
                )
                db.add(asset)
                await db.flush()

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
        raise NotFoundError("Account not found")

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
