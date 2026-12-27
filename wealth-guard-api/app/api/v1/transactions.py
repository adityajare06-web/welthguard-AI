"""Transactions API routes."""

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db_session
from app.core.exceptions import NotFoundError, ValidationError
from app.models.transaction import (
    Account,
    AccountType,
    Transaction,
    TransactionCategory,
    TransactionType,
    Budget,
)
from app.schemas.transaction import (
    TransactionCreate,
    TransactionUpdate,
    TransactionResponse,
    TransactionListResponse,
    AccountCreate,
    AccountUpdate,
    AccountResponse,
    BudgetCreate,
    BudgetUpdate,
    BudgetResponse,
)
from app.api.v1.deps import get_current_user, PaginationParams, PaginatedResponse
from app.models.user import User

router = APIRouter(prefix="/transactions", tags=["Transactions"])


# Transaction endpoints
@router.get("", response_model=TransactionListResponse)
async def list_transactions(
    pagination: PaginationParams = Depends(),
    type: Optional[TransactionType] = Query(None),
    category: Optional[TransactionCategory] = Query(None),
    account_id: Optional[UUID] = Query(None),
    start_date: Optional[date] = Query(None),
    end_date: Optional[date] = Query(None),
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List transactions with filters and pagination."""
    query = select(Transaction).where(Transaction.user_id == current_user.id)

    if type:
        query = query.where(Transaction.type == type)
    if category:
        query = query.where(Transaction.category == category)
    if account_id:
        query = query.where(Transaction.account_id == account_id)
    if start_date:
        query = query.where(Transaction.date >= start_date)
    if end_date:
        query = query.where(Transaction.date <= end_date)

    query = query.order_by(desc(Transaction.date), desc(Transaction.created_at))

    # Get total count
    count_query = select(func.count()).select_from(query.subquery())
    total = await db.scalar(count_query)

    # Apply pagination
    query = query.offset(pagination.offset).limit(pagination.limit)
    result = await db.execute(query)
    transactions = result.scalars().all()

    return TransactionListResponse(
        items=[TransactionResponse.model_validate(t) for t in transactions],
        total=total,
        page=pagination.page,
        page_size=pagination.page_size,
        total_pages=(total + pagination.page_size - 1) // pagination.page_size if total > 0 else 1
    )


@router.post("", response_model=TransactionResponse, status_code=status.HTTP_201_CREATED)
async def create_transaction(
    transaction_data: TransactionCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new transaction."""
    # Verify or resolve account for user
    account = None
    if transaction_data.account_id:
        account = await db.get(Account, transaction_data.account_id)
        if not account or account.user_id != current_user.id:
            raise NotFoundError("Account not found")
    else:
        existing_acc = await db.execute(
            select(Account).where(Account.user_id == current_user.id).limit(1)
        )
        account = existing_acc.scalar_one_or_none()
        if not account:
            account = Account(
                user_id=current_user.id,
                name="Primary Account",
                type=AccountType.SAVINGS,
                balance=Decimal("0"),
                currency=current_user.currency or "INR",
            )
            db.add(account)
            await db.flush()

    transaction = Transaction(
        user_id=current_user.id,
        account_id=account.id,
        type=transaction_data.type,
        category=transaction_data.category,
        amount=transaction_data.amount,
        description=transaction_data.description,
        date=datetime.combine(transaction_data.date, datetime.min.time(), tzinfo=timezone.utc),
        encrypted_notes=transaction_data.notes,
        tags=transaction_data.tags,
        recurring_rule=transaction_data.recurring_rule,
        asset_id=transaction_data.asset_id,
        quantity=transaction_data.quantity,
        fees=transaction_data.fees,
        taxes=transaction_data.taxes,
    )
    db.add(transaction)

    # Update account balance
    if transaction_data.type == TransactionType.INCOME:
        account.balance += transaction_data.amount
    else:
        account.balance -= transaction_data.amount

    await db.commit()
    await db.refresh(transaction)

    return TransactionResponse.model_validate(transaction)


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def get_transaction(
    transaction_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get a single transaction."""
    transaction = await db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != current_user.id:
        raise NotFoundError("Transaction not found")
    return TransactionResponse.model_validate(transaction)


@router.put("/{transaction_id}", response_model=TransactionResponse)
async def update_transaction(
    transaction_id: UUID,
    transaction_data: TransactionUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a transaction."""
    transaction = await db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != current_user.id:
        raise NotFoundError("Transaction not found")

    # Reverse old balance impact
    account = await db.get(Account, transaction.account_id)
    if transaction.type == TransactionType.INCOME:
        account.balance -= transaction.amount
    else:
        account.balance += transaction.amount

    # Apply updates
    update_data = transaction_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(transaction, field, value)

    # Apply new balance impact
    if transaction.type == TransactionType.INCOME:
        account.balance += transaction.amount
    else:
        account.balance -= transaction.amount

    await db.commit()
    await db.refresh(transaction)
    return TransactionResponse.model_validate(transaction)


@router.delete("/all")
async def delete_all_transactions(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete all transactions for the current user and reverse their account balance impact."""
    result = await db.execute(
        select(Transaction).where(Transaction.user_id == current_user.id)
    )
    txs = result.scalars().all()
    if not txs:
        return {"deleted_count": 0}

    acc_res = await db.execute(
        select(Account).where(Account.user_id == current_user.id)
    )
    accounts_by_id = {acc.id: acc for acc in acc_res.scalars().all()}

    for tx in txs:
        acc = accounts_by_id.get(tx.account_id)
        if acc is not None:
            if tx.type == TransactionType.INCOME:
                acc.balance = (acc.balance or Decimal("0")) - tx.amount
            else:
                acc.balance = (acc.balance or Decimal("0")) + tx.amount
        await db.delete(tx)

    await db.commit()
    return {"deleted_count": len(txs)}


@router.delete("/{transaction_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_transaction(
    transaction_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a transaction."""
    transaction = await db.get(Transaction, transaction_id)
    if not transaction or transaction.user_id != current_user.id:
        raise NotFoundError("Transaction not found")

    # Reverse balance impact
    account = await db.get(Account, transaction.account_id)
    if transaction.type == TransactionType.INCOME:
        account.balance -= transaction.amount
    else:
        account.balance += transaction.amount

    await db.delete(transaction)
    await db.commit()


# Account endpoints
@router.get("/accounts/", response_model=List[AccountResponse])
async def list_accounts(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all accounts for current user."""
    result = await db.execute(
        select(Account).where(Account.user_id == current_user.id).order_by(Account.name)
    )
    accounts = result.scalars().all()
    return [a.to_dict() for a in accounts]


@router.post("/accounts/", response_model=AccountResponse, status_code=status.HTTP_201_CREATED)
async def create_account(
    account_data: AccountCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new account."""
    account = Account(
        user_id=current_user.id,
        name=account_data.name,
        type=account_data.type,
        balance=account_data.initial_balance or Decimal("0"),
        currency=account_data.currency or "INR",
        institution=account_data.institution,
        account_number=account_data.account_number_masked or None,
        ifsc_code=account_data.ifsc_code,
        sync_enabled=account_data.sync_enabled,
        notes=account_data.notes,
    )
    db.add(account)
    await db.commit()
    await db.refresh(account)
    return account.to_dict()


@router.get("/accounts/{account_id}", response_model=AccountResponse)
async def get_account(
    account_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Get a single account."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account not found")
    return account.to_dict()


@router.put("/accounts/{account_id}", response_model=AccountResponse)
async def update_account(
    account_id: UUID,
    account_data: AccountUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update an account."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account not found")

    update_data = account_data.model_dump(exclude_unset=True)
    if "account_number_masked" in update_data:
        update_data["account_number"] = update_data.pop("account_number_masked") or None
    for field, value in update_data.items():
        setattr(account, field, value)

    await db.commit()
    await db.refresh(account)
    return account.to_dict()


@router.delete("/accounts/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    account_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete an account."""
    account = await db.get(Account, account_id)
    if not account or account.user_id != current_user.id:
        raise NotFoundError("Account not found")

    await db.delete(account)
    await db.commit()


# Budget endpoints
@router.get("/budgets/", response_model=List[BudgetResponse])
async def list_budgets(
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """List all budgets for current user."""
    result = await db.execute(
        select(Budget).where(Budget.user_id == current_user.id).order_by(Budget.category)
    )
    budgets = result.scalars().all()
    return [b.to_dict() for b in budgets]


@router.post("/budgets/", response_model=BudgetResponse, status_code=status.HTTP_201_CREATED)
async def create_budget(
    budget_data: BudgetCreate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Create a new budget."""
    budget = Budget(
        user_id=current_user.id,
        category=budget_data.category,
        amount=budget_data.amount,
        period=budget_data.period,
        alert_threshold=budget_data.alert_threshold or Decimal("0.8"),
    )
    db.add(budget)
    await db.commit()
    await db.refresh(budget)
    return budget.to_dict()


@router.put("/budgets/{budget_id}", response_model=BudgetResponse)
async def update_budget(
    budget_id: UUID,
    budget_data: BudgetUpdate,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Update a budget."""
    budget = await db.get(Budget, budget_id)
    if not budget or budget.user_id != current_user.id:
        raise NotFoundError("Budget not found")

    update_data = budget_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(budget, field, value)

    await db.commit()
    await db.refresh(budget)
    return budget.to_dict()


@router.delete("/budgets/{budget_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_budget(
    budget_id: UUID,
    db: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
):
    """Delete a budget."""
    budget = await db.get(Budget, budget_id)
    if not budget or budget.user_id != current_user.id:
        raise NotFoundError("Budget not found")

    await db.delete(budget)
    await db.commit()