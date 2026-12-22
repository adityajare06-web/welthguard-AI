import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, ChartSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { TiltCard } from '@components/common/TiltCard'
import { api } from '@services/api'
import { CashFlowSankey } from '@components/dashboard/CashFlowSankey'
import { SpendingDonutAndPayees } from '@components/dashboard/SpendingDonutAndPayees'
import { CategoryTrendChart } from '@components/dashboard/CategoryTrendChart'
import {
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  Plus,
  MessageSquare,
  Wallet,
  TrendingUp,
  Percent,
} from 'lucide-react'

interface Transaction {
  id: string
  date: string
  type: string
  category: string
  subcategory?: string
  amount: number
  description: string
}

export function Dashboard() {
  const { user } = useAuth()
  const [datePreset, setDatePreset] = useState<'all' | 'month' | '30d' | '90d'>('all')

  const {
    data: transactions,
    isLoading: transactionsLoading,
    refetch: refetchTransactions,
  } = useQuery({
    queryKey: ['transactions', user?.id],
    queryFn: () => api.getTransactions({ user_id: user?.id }),
    enabled: !!user,
    refetchOnWindowFocus: false,
  })

  const { data: holdings, isLoading: portfoliosLoading } = useQuery({
    queryKey: ['holdings', user?.id],
    queryFn: () => api.getPortfolioAllocation(),
    enabled: !!user,
  })

  const { data: netWorth, isLoading: netWorthLoading } = useQuery({
    queryKey: ['networth', user?.id],
    queryFn: () => api.getNetWorth(),
    enabled: !!user,
  })

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: () => {
      refetchTransactions()
    },
  })

  const rawTxList: Transaction[] = Array.isArray(transactions) ? transactions : []
  const txList = useMemo(() => {
    if (datePreset === 'all') return rawTxList
    const now = new Date()
    let cutoff = new Date(0)
    if (datePreset === 'month') {
      cutoff = new Date(now.getFullYear(), now.getMonth(), 1)
    } else if (datePreset === '30d') {
      cutoff = new Date(now.getTime() - 30 * 86400000)
    } else if (datePreset === '90d') {
      cutoff = new Date(now.getTime() - 90 * 86400000)
    }
    return rawTxList.filter((t) => new Date(t.date) >= cutoff)
  }, [rawTxList, datePreset])
  const holdingList: any[] = Array.isArray(holdings) ? holdings : []

  if (transactionsLoading || portfoliosLoading || netWorthLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={2} />
        <ChartSkeleton height={320} />
        <TableSkeleton rows={4} cols={5} />
      </div>
    )
  }

  const totalIncome = txList
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const totalExpense = txList
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount || 0), 0)

  const netCashFlow = totalIncome - totalExpense
  const savingsRate = totalIncome > 0 ? Math.max(0, Math.round((netCashFlow / totalIncome) * 100)) : 0

  const portfolioValue = holdingList.reduce((sum, h) => sum + Number(h.current_value || 0), 0)
  const netWorthVal = Number(netWorth?.net_worth || 0)

  const categoryTotals: Record<string, number> = {}
  txList
    .filter((t) => t.type === 'expense')
    .forEach((t) => {
      const cat = t.category || 'other_expense'
      categoryTotals[cat] = (categoryTotals[cat] || 0) + Number(t.amount || 0)
    })

  const firstName = user?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#00b3dd]">
            FINANCIAL GALLERY
          </p>
          <h1 className="font-display-serif font-light text-4xl sm:text-[44px] leading-[0.95] tracking-tight text-white mt-1.5">
            <em className="italic">Good</em> to see you, {firstName}.
          </h1>
          <p className="text-sm font-light text-[#9f9fa0] mt-1.5">
            Live cash flow, category allocation, and net worth telemetry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-lg bg-[#11141B] border border-white/[0.08] p-0.5 text-xs">
            {[
              { id: 'all', label: 'All Time' },
              { id: 'month', label: 'This Month' },
              { id: '30d', label: '30D' },
              { id: '90d', label: '90D' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setDatePreset(p.id as any)}
                className={`px-2.5 py-1.5 rounded-md transition-colors ${
                  datePreset === p.id
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-medium'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Link to="/chat" className="btn-secondary text-xs py-2 px-3.5">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Ask AI Analyst</span>
          </Link>
          <Link to="/transactions" className="btn-primary text-xs py-2 px-3.5">
            <Plus className="w-3.5 h-3.5" />
            <span>Record Transaction</span>
          </Link>
        </div>
      </div>

      {/* Top 4 KPI Grid (3D Interactive Spatial Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 scene-3d">
        <TiltCard className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Net Inbound</p>
            <p className="text-xl font-mono font-semibold text-white tabular-nums">
              ₹{totalIncome.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-zinc-500">Recorded inflows</p>
          </div>
        </TiltCard>

        <TiltCard className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
            <ArrowDownRight className="w-5 h-5 text-rose-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Net Outbound</p>
            <p className="text-xl font-mono font-semibold text-white tabular-nums">
              ₹{totalExpense.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-zinc-500">Direct expenses</p>
          </div>
        </TiltCard>

        <TiltCard className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">Net Cash Flow</p>
            <p
              className={`text-xl font-mono font-semibold tabular-nums ${
                netCashFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {netCashFlow >= 0 ? '+' : '-'}₹{Math.abs(netCashFlow).toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-zinc-500">
              Net Worth ₹{netWorthVal.toLocaleString('en-IN')}
            </p>
          </div>
        </TiltCard>

        <TiltCard className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center shrink-0">
            {portfolioValue > 0 ? (
              <TrendingUp className="w-5 h-5 text-amber-400" />
            ) : (
              <Percent className="w-5 h-5 text-amber-400" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs text-zinc-400">
              {portfolioValue > 0 ? 'Portfolio Corpus' : 'Savings Rate'}
            </p>
            <p className="text-xl font-mono font-semibold text-white tabular-nums">
              {portfolioValue > 0
                ? `₹${portfolioValue.toLocaleString('en-IN')}`
                : `${savingsRate}%`}
            </p>
            <p className="text-[11px] text-zinc-500">
              {portfolioValue > 0 ? `${savingsRate}% savings rate` : 'Of total inflows'}
            </p>
          </div>
        </TiltCard>
      </div>

      {/* Cash Flow Super-Card + 5-Pill Strip + Sankey */}
      <div className="card p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Multi-Stage Cash Flow &amp; Settlement Sankey
            </p>
            <h2 className="text-base font-semibold text-white mt-0.5">
              Accounts Cash Flow &amp; Allocations
            </h2>
          </div>
          {txList.length === 0 && portfolioValue === 0 && (
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
              Sample Preview — Add transactions to see live flows
            </span>
          )}
        </div>

        {/* 5-Pill Summary Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <div className="rounded-lg px-3.5 py-2.5 bg-emerald-500/10 border border-emerald-500/20">
            <p className="text-[11px] text-emerald-400 font-medium">External Inbound</p>
            <p className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
              ₹{(totalIncome || 209000).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg px-3.5 py-2.5 bg-blue-500/10 border border-blue-500/20">
            <p className="text-[11px] text-blue-400 font-medium">Net Worth Assets</p>
            <p className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
              ₹{Number(netWorth?.total_assets || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg px-3.5 py-2.5 bg-violet-500/10 border border-violet-500/20">
            <p className="text-[11px] text-violet-400 font-medium">Portfolio &amp; SIPs</p>
            <p className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
              ₹{(portfolioValue || 89000).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg px-3.5 py-2.5 bg-amber-500/10 border border-amber-500/20">
            <p className="text-[11px] text-amber-400 font-medium">Liabilities</p>
            <p className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
              ₹{Number(netWorth?.total_liabilities || 0).toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-lg px-3.5 py-2.5 bg-rose-500/10 border border-rose-500/20">
            <p className="text-[11px] text-rose-400 font-medium">Living Spends</p>
            <p className="text-sm font-mono font-semibold text-white mt-0.5 tabular-nums">
              ₹{(totalExpense || 120000).toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* Sankey Diagram */}
        <CashFlowSankey
          totalIncome={totalIncome}
          totalExpense={totalExpense}
          portfolioValue={portfolioValue}
          categoryTotals={categoryTotals}
        />
      </div>

      {/* 50/50 Split: Spending Donut + Top Payees */}
      <SpendingDonutAndPayees transactions={txList} />

      {/* Stacked Category Trend Chart */}
      <CategoryTrendChart transactions={txList} />

      {/* Recent Transactions Ledger */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-white">Recent Transactions</h3>
            <p className="text-xs text-zinc-500 mt-0.5">Latest ledger activity across linked accounts</p>
          </div>
          <button
            className="btn-outline py-1.5 px-3 text-xs"
            onClick={() => refetchTransactions()}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>
        <div className="p-0">
          {txList.length > 0 ? (
            <div className="table-container rounded-none border-0">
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
                    .slice(0, 10)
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
                        <td className="capitalize text-zinc-200">
                          {String(t.category || '').replace(/_/g, ' ')}
                        </td>
                        <td className="truncate max-w-xs text-zinc-400">{t.description}</td>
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
                            label="Hold to delete transaction"
                            onConfirm={() => deleteTransactionMutation.mutate(t.id)}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title="No transactions recorded yet"
              description="Add your first income or expense entry in Transactions to populate your live charts."
              actionLabel="Add Transaction"
              actionHref="/transactions"
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default Dashboard
