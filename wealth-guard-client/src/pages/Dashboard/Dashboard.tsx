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
  MessageSquare,
  Wallet,
  TrendingUp,
  Percent,
  Sparkles,
  Landmark,
  Plus,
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
      {/* OLED Glass Command Strip */}
      <div className="card card-glow p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono uppercase tracking-widest text-emerald-400 [.light_&]:text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>Live Telemetry · Synced</span>
          </div>
          <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white [.light_&]:text-neutral-950">
            Welcome back, {firstName}
          </h2>
          <p className="text-xs text-zinc-400 [.light_&]:text-neutral-500">
            Real-time cash flow, Indian Demat holdings, and AI wealth insights in one glass workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-black/35 [.light_&]:bg-neutral-100 border border-white/[0.08] [.light_&]:border-neutral-200 p-1 text-xs">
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
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  datePreset === p.id
                    ? 'bg-blue-600 text-white font-medium shadow-sm'
                    : 'text-zinc-400 [.light_&]:text-neutral-500 hover:text-white [.light_&]:hover:text-neutral-900'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Link to="/transactions" className="btn-primary text-xs h-9 px-3.5 inline-flex items-center gap-1.5">
            <Plus className="w-3.5 h-3.5" />
            <span>Record Txn</span>
          </Link>
          <Link to="/chat" className="btn-secondary text-xs h-9 px-3.5 inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            <span>Ask AI</span>
          </Link>
        </div>
      </div>

      {/* 4 Progress Metric Cards with Inline Area Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 scene-3d">
        {[
          {
            label: 'Total balance',
            val: `₹${netWorthVal.toLocaleString('en-IN')}`,
            badge: netCashFlow >= 0 ? `+${savingsRate}%` : `${savingsRate}%`,
            positive: netCashFlow >= 0,
            sub: 'Cash + Demat + Crypto',
            stroke: '#38bdf8',
            fillId: 'spark-balance',
            path: 'M0 32 C22 30, 34 20, 52 22 C70 24, 84 10, 104 12 C122 14, 136 5, 160 4',
            icon: Wallet,
            iconColor: 'text-sky-400 [.light_&]:text-sky-600',
          },
          {
            label: 'Income',
            val: `₹${totalIncome.toLocaleString('en-IN')}`,
            badge: 'Inflows',
            positive: true,
            sub: 'Salary, Dividends & Credits',
            stroke: '#10b981',
            fillId: 'spark-income',
            path: 'M0 34 C24 28, 42 26, 62 18 C82 10, 96 16, 118 9 C136 4, 148 7, 160 3',
            icon: ArrowUpRight,
            iconColor: 'text-emerald-400 [.light_&]:text-emerald-600',
          },
          {
            label: 'Expenses',
            val: `₹${totalExpense.toLocaleString('en-IN')}`,
            badge: 'Outflows',
            positive: false,
            sub: 'UPI, Cards & Bills',
            stroke: '#f43f5e',
            fillId: 'spark-expense',
            path: 'M0 14 C22 18, 40 28, 60 22 C82 16, 98 29, 120 24 C138 20, 150 28, 160 26',
            icon: ArrowDownRight,
            iconColor: 'text-rose-400 [.light_&]:text-rose-600',
          },
          {
            label: portfolioValue > 0 ? 'Invested' : 'Savings rate',
            val: portfolioValue > 0 ? `₹${portfolioValue.toLocaleString('en-IN')}` : `${savingsRate}%`,
            badge: `${savingsRate}% saved`,
            positive: true,
            sub: 'Equities, MFs & SIPs',
            stroke: '#818cf8',
            fillId: 'spark-invested',
            path: 'M0 34 C26 31, 46 25, 68 22 C90 19, 108 11, 130 9 C144 8, 152 5, 160 2',
            icon: portfolioValue > 0 ? TrendingUp : Percent,
            iconColor: 'text-indigo-400 [.light_&]:text-indigo-600',
          },
        ].map((kpi) => {
          const Icon = kpi.icon
          return (
            <TiltCard key={kpi.label} className="card-glow p-4 flex flex-col justify-between gap-3">
              <div className="relative z-10 flex items-center justify-between">
                <div className="w-9 h-9 rounded-xl bg-white/[0.06] [.light_&]:bg-neutral-100 border border-white/[0.08] [.light_&]:border-neutral-200 flex items-center justify-center">
                  <Icon className={`w-4 h-4 ${kpi.iconColor}`} />
                </div>
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    kpi.positive
                      ? 'bg-emerald-500/15 text-emerald-400 [.light_&]:bg-emerald-100 [.light_&]:text-emerald-700'
                      : 'bg-rose-500/15 text-rose-400 [.light_&]:bg-rose-100 [.light_&]:text-rose-700'
                  }`}
                >
                  {kpi.badge}
                </span>
              </div>

              <div className="relative z-10 flex items-end justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium text-zinc-400 [.light_&]:text-neutral-500">
                    {kpi.label}
                  </p>
                  <p className="text-xl sm:text-2xl font-semibold text-white [.light_&]:text-neutral-950 tabular-nums tracking-tight truncate">
                    {kpi.val}
                  </p>
                </div>

                <svg viewBox="0 0 160 38" className="w-20 h-9 shrink-0 overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id={kpi.fillId} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={kpi.stroke} stopOpacity="0.35" />
                      <stop offset="100%" stopColor={kpi.stroke} stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d={`${kpi.path} L160 38 L0 38 Z`} fill={`url(#${kpi.fillId})`} />
                  <path d={kpi.path} fill="none" stroke={kpi.stroke} strokeWidth="2" strokeLinecap="round" />
                </svg>
              </div>

              <div className="relative z-10 pt-2.5 border-t border-white/[0.06] [.light_&]:border-neutral-200/80 flex items-center justify-between text-[11px] text-zinc-500">
                <span className="truncate">{kpi.sub}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">Live</span>
              </div>
            </TiltCard>
          )
        })}
      </div>

      {/* Bento Quick-Insights Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 card card-glow p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-sky-400 [.light_&]:text-sky-600">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Wealth Copilot</span>
            </div>
            <p className="text-sm font-medium text-white [.light_&]:text-neutral-950">
              Ask about spending leaks, portfolio risk, or upload a Demat screenshot.
            </p>
          </div>
          <Link to="/chat" className="btn-primary text-xs px-4 py-2.5 shrink-0 inline-flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Open Copilot</span>
          </Link>
        </div>

        <div className="lg:col-span-3 card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-400 [.light_&]:text-neutral-500 font-medium">Savings Velocity</span>
            <span className="font-mono font-semibold text-emerald-400 [.light_&]:text-emerald-600">
              {savingsRate}%
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.06] [.light_&]:bg-neutral-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-sky-400 to-emerald-400 transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(4, Number(savingsRate) || 0))}%` }}
            />
          </div>
          <p className="text-[11px] text-zinc-500">Target benchmark: 30%+ monthly savings</p>
        </div>

        <Link
          to="/accounts"
          className="lg:col-span-3 card p-4 sm:p-5 flex items-center justify-between gap-3 hover:border-sky-500/35 transition-colors"
        >
          <div className="space-y-1">
            <span className="text-xs font-medium text-zinc-400 [.light_&]:text-neutral-500">Connected Hub</span>
            <p className="text-sm font-semibold text-white [.light_&]:text-neutral-950">
              Banks, PDF &amp; Demat
            </p>
            <p className="text-[11px] text-sky-400 [.light_&]:text-sky-600">Sync or import →</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center shrink-0">
            <Landmark className="w-5 h-5 text-sky-400" />
          </div>
        </Link>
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
