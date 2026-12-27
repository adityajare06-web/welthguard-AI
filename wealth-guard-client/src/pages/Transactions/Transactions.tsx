import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { SwipeableRow } from '@components/common/SwipeableRow'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import { useDebounce } from '@hooks/useDebounce'
import { AlertCircle, CheckCircle2, Plus, ArrowUpRight, ArrowDownRight, ArrowLeftRight, Search, ChevronLeft, ChevronRight } from 'lucide-react'

const EXPENSE_CATEGORIES = [
  { value: 'food', label: 'Food & Dining' },
  { value: 'housing', label: 'Housing & Rent' },
  { value: 'transportation', label: 'Transportation' },
  { value: 'utilities', label: 'Utilities' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'subscriptions', label: 'Subscriptions' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'entertainment', label: 'Entertainment' },
  { value: 'education', label: 'Education' },
  { value: 'taxes', label: 'Taxes' },
  { value: 'other_expense', label: 'Other Expense' },
]

const INCOME_CATEGORIES = [
  { value: 'salary', label: 'Salary' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'business', label: 'Business' },
  { value: 'dividends', label: 'Dividends' },
  { value: 'interest', label: 'Interest' },
  { value: 'other_income', label: 'Other Income' },
]

export function Transactions() {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    category: 'other_expense',
    amount: '',
    description: '',
    date: new Date().toISOString().split('T')[0],
  })
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [page, setPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
  const debouncedSearch = useDebounce(searchTerm, 300)
  const { triggerBurst, ParticleLayer } = useParticleBurst()

  const {
    data: paginatedData,
    isLoading: transactionsLoading,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: ['transactions', user?.id, page],
    queryFn: () => api.getTransactionsPaginated({ user_id: user?.id, page, page_size: 25 }),
    enabled: !!user,
    refetchOnWindowFocus: false,
  })

  const createTransactionMutation = useMutation({
    mutationFn: (data: any) => api.createTransaction(data),
    onSuccess: () => {
      refetchTransactions()
      setFormData({
        type: 'expense',
        category: 'other_expense',
        amount: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
      })
      setSuccessMsg('Transaction recorded successfully.')
      setErrorMsg('')
      triggerBurst()
    },
    onError: (err: any) => {
      const detail = err?.response?.data?.detail
      const msg = Array.isArray(detail)
        ? detail.map((d: any) => d?.msg || String(d)).join(', ')
        : detail || err?.response?.data?.error?.message || 'Failed to add transaction.'
      setErrorMsg(msg)
      setSuccessMsg('')
    },
  })

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: () => {
      refetchTransactions()
    },
  })

  const deleteAllTransactionsMutation = useMutation({
    mutationFn: () => api.deleteAllTransactions(),
    onSuccess: (res: any) => {
      refetchTransactions()
      setErrorMsg('')
      setSuccessMsg(`Deleted ${res?.deleted_count ?? 'all'} transactions and restored account balances.`)
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        'Failed to delete all transactions.'
      setErrorMsg(msg)
      setSuccessMsg('')
    },
  })

  if (transactionsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={6} />
      </div>
    )
  }

  const allPageItems: any[] = Array.isArray(paginatedData?.items) ? paginatedData.items : []
  const totalCount = Number(paginatedData?.total ?? allPageItems.length)
  const totalPages = Math.max(1, Number(paginatedData?.total_pages ?? 1))

  const txList: any[] = debouncedSearch.trim()
    ? allPageItems.filter((t) => {
        const q = debouncedSearch.toLowerCase()
        return (
          String(t.description || '').toLowerCase().includes(q) ||
          String(t.category || '').toLowerCase().includes(q) ||
          String(t.type || '').toLowerCase().includes(q)
        )
      })
    : allPageItems

  const totalIncome = txList
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const totalExpense = txList
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const netCashflow = totalIncome - totalExpense

  const handleTypeChange = (newType: 'income' | 'expense') => {
    setFormData((prev) => ({
      ...prev,
      type: newType,
      category: newType === 'income' ? 'salary' : 'other_expense',
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    const parsedAmount = parseFloat(formData.amount)
    if (!parsedAmount || parsedAmount <= 0) {
      setErrorMsg('Please enter a valid positive amount.')
      return
    }
    if (!formData.description.trim()) {
      setErrorMsg('Please enter a description.')
      return
    }
    createTransactionMutation.mutate({
      type: formData.type,
      category: formData.category,
      amount: parsedAmount,
      description: formData.description.trim(),
      date: formData.date,
    })
  }

  const categories = formData.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES

  return (
    <div className="space-y-6">
      <ParticleLayer />
      {/* Header */}
      <div className="card card-glow p-5">
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
          Ledger &amp; Cashflow Audit
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-white [.light_&]:text-neutral-950 mt-1">
          Transactions
        </h2>
        <p className="text-sm text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
          Record and audit inflows and outflows across your accounts.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card card-glow p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Total Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="stat-value text-emerald-400">₹{totalIncome.toLocaleString('en-IN')}</p>
        </div>
        <div className="card card-glow p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Total Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-400" />
          </div>
          <p className="stat-value text-rose-400">₹{totalExpense.toLocaleString('en-IN')}</p>
        </div>
        <div className="card card-glow p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Net Cashflow</span>
          </div>
          <p className={`stat-value ${netCashflow >= 0 ? 'text-white' : 'text-rose-400'}`}>
            {netCashflow >= 0 ? '+' : '-'}₹{Math.abs(netCashflow).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Transaction Form */}
        <div className="lg:col-span-4">
          <div className="card">
            <div className="card-header">
              <h3 className="text-sm font-semibold text-white">Record Transaction</h3>
            </div>
            <form onSubmit={handleSubmit} className="card-body space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-[#0D1016] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => handleTypeChange('expense')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    formData.type === 'expense'
                      ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange('income')}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    formData.type === 'income'
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  Income
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Category</label>
                <select
                  className="input"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  {categories.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Amount (₹)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="input font-mono"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Description</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Grocery store, Monthly salary"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date</label>
                <input
                  type="date"
                  className="input font-mono"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={createTransactionMutation.isPending}
                className="btn-primary w-full py-2.5"
              >
                <Plus className="w-4 h-4" />
                <span>{createTransactionMutation.isPending ? 'Saving...' : 'Add Transaction'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Ledger Table */}
        <div className="lg:col-span-8">
          <div className="card">
            <div className="card-header flex-wrap gap-2">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-white">Ledger History</h3>
                <span className="text-xs font-mono text-zinc-500">
                  {totalCount} entries
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search ledger..."
                    aria-label="Search ledger transactions"
                    className="input h-8 pl-8 pr-3 text-xs w-44 sm:w-52"
                  />
                </div>
                {totalCount > 0 && (
                  <HoldToConfirmButton
                    onConfirm={() => deleteAllTransactionsMutation.mutate()}
                    label={deleteAllTransactionsMutation.isPending ? 'Deleting...' : 'Hold to Delete All'}
                    holdMs={900}
                    disabled={deleteAllTransactionsMutation.isPending}
                  />
                )}
              </div>
            </div>
            <div className="p-0">
              {txList.length > 0 ? (
                <>
                  {/* Mobile Swipeable List */}
                  <div className="sm:hidden divide-y divide-white/[0.06]">
                    {[...txList]
                      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                      .map((t) => (
                        <SwipeableRow key={t.id} onDelete={() => deleteTransactionMutation.mutate(t.id)}>
                          <div className="p-3.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-white truncate">{t.description}</p>
                              <p className="text-[11px] text-zinc-500 mt-0.5 capitalize">
                                {new Date(t.date).toLocaleDateString('en-IN')} · {String(t.category || '').replace(/_/g, ' ')}
                              </p>
                            </div>
                            <span
                              className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                                t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {t.type === 'income' ? '+' : '-'}₹{Number(t.amount).toLocaleString('en-IN')}
                            </span>
                          </div>
                        </SwipeableRow>
                      ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden sm:block table-container rounded-none border-0">
                    <table className="table text-xs">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Type</th>
                          <th>Category</th>
                          <th>Description</th>
                          <th className="text-right">Amount</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...txList]
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map((t) => (
                            <tr key={t.id}>
                              <td className="font-mono text-zinc-400">
                                {new Date(t.date).toLocaleDateString('en-IN')}
                              </td>
                              <td>
                                {t.type === 'income' ? (
                                  <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    Income
                                  </span>
                                ) : (
                                  <span className="badge bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                    Expense
                                  </span>
                                )}
                              </td>
                              <td className="capitalize text-zinc-300">
                                {String(t.category || '').replace(/_/g, ' ')}
                              </td>
                              <td className="text-zinc-400 max-w-xs truncate">{t.description}</td>
                              <td className="text-right font-mono font-medium tabular-nums">
                                {t.type === 'income' ? (
                                  <span className="text-emerald-400">
                                    +₹{Number(t.amount).toLocaleString('en-IN')}
                                  </span>
                                ) : (
                                  <span className="text-rose-400">
                                    -₹{Number(t.amount).toLocaleString('en-IN')}
                                  </span>
                                )}
                              </td>
                              <td className="text-right">
                                <HoldToConfirmButton
                                  iconOnly
                                  onConfirm={() => deleteTransactionMutation.mutate(t.id)}
                                />
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Footer */}
                  {totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400">
                      <span>
                        Page <span className="font-mono text-white">{page}</span> of{' '}
                        <span className="font-mono text-white">{totalPages}</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => Math.max(1, p - 1))}
                          className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-40"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>Prev</span>
                        </button>
                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                          className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-40"
                        >
                          <span>Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <EmptyState
                  icon={ArrowLeftRight}
                  title="No transactions yet"
                  description="Use the form on the left to record your first income or expense entry."
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Transactions
