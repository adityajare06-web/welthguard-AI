import { Link } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'
import { ArrowUpRight, ArrowDownRight, RefreshCw, Plus, MessageSquare, Wallet, TrendingUp } from 'lucide-react'

interface Transaction {
  id: string
  date: string
  type: string
  category: string
  subcategory?: string
  amount: number
  description: string
}

interface PortfolioSummary {
  totalValue: number
  dailyChange: number
  dailyChangePct: number
  assets: number
  holdings: number
}

export function Dashboard() {
  const { user } = useAuth()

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

  const {
    data: portfolios,
    isLoading: portfoliosLoading,
  } = useQuery({
    queryKey: ['portfolios', user?.id],
    queryFn: () => api.getPortfolios(),
    enabled: !!user,
  })

  const {
    data: netWorth,
    isLoading: netWorthLoading,
  } = useQuery({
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

  if (transactionsLoading || portfoliosLoading || netWorthLoading) {
    return <LoadingSpinner fullScreen />
  }

  const txList: Transaction[] = Array.isArray(transactions) ? transactions : []

  const totalIncome = txList
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0)

  const totalExpense = txList
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0)

  const portfolio = Array.isArray(portfolios) ? portfolios[0] : null
  const portfolioSummary: PortfolioSummary = portfolio
    ? {
        totalValue: portfolio.current_value || 0,
        dailyChange: portfolio.unrealized_pnl || 0,
        dailyChangePct: portfolio.unrealized_pnl_pct || 0,
        assets: portfolio.holdings?.length || 0,
        holdings: portfolio.holdings?.length || 0,
      }
    : {
        totalValue: 0,
        dailyChange: 0,
        dailyChangePct: 0,
        assets: 0,
        holdings: 0,
      }

  const netWorthSummary = netWorth?.total_assets
    ? {
        totalAssets: netWorth.total_assets,
        totalLiabilities: netWorth.total_liabilities,
        netWorth: netWorth.net_worth,
      }
    : {
        totalAssets: 0,
        totalLiabilities: 0,
        netWorth: 0,
      }

  const firstName = user?.full_name?.split(' ')[0] || 'there'

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Welcome back, {firstName}
          </h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            Consolidated cashflow, net worth, and portfolio performance.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Net Worth</span>
            <Wallet className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="stat-value text-white">
            ₹{netWorthSummary.netWorth.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-zinc-500 font-mono">
            Assets ₹{netWorthSummary.totalAssets.toLocaleString('en-IN')}
          </p>
        </div>

        <div className="card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Portfolio Value</span>
            <TrendingUp className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="stat-value text-white">
            ₹{portfolioSummary.totalValue.toLocaleString('en-IN')}
          </p>
          <p className={`text-xs font-mono ${portfolioSummary.dailyChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {portfolioSummary.dailyChangePct >= 0 ? '+' : ''}
            {portfolioSummary.dailyChangePct.toFixed(2)}% unrealized
          </p>
        </div>

        <div className="card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Total Income</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="stat-value text-emerald-400">
            ₹{totalIncome.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-zinc-500">Recorded inflows</p>
        </div>

        <div className="card p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Total Expenses</span>
            <ArrowDownRight className="w-4 h-4 text-rose-400" />
          </div>
          <p className="stat-value text-rose-400">
            ₹{totalExpense.toLocaleString('en-IN')}
          </p>
          <p className="text-xs text-zinc-500">Recorded outflows</p>
        </div>
      </div>

      {/* Recent Transactions */}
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
                        <td className="text-zinc-200">{t.category}</td>
                        <td className="truncate max-w-xs text-zinc-400">{t.description}</td>
                        <td className="text-right font-mono font-medium tabular-nums">
                          {t.type === 'income' ? (
                            <span className="text-emerald-400">+₹{t.amount.toLocaleString('en-IN')}</span>
                          ) : (
                            <span className="text-rose-400">-₹{t.amount.toLocaleString('en-IN')}</span>
                          )}
                        </td>
                        <td className="text-right">
                          <button
                            onClick={() => deleteTransactionMutation.mutate(t.id)}
                            className="text-xs text-zinc-500 hover:text-rose-400 transition-colors"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-medium text-zinc-300">No transactions recorded yet</p>
              <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                Add your first income or expense entry in Transactions to populate your cashflow ledger.
              </p>
              <Link to="/transactions" className="btn-secondary mt-4 text-xs py-2 px-4 inline-flex">
                <Plus className="w-3.5 h-3.5" />
                <span>Add Transaction</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Portfolio Allocation */}
      {portfolio && portfolio.holdings?.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white">Portfolio Allocation</h3>
            <Link to="/portfolio" className="text-xs text-zinc-400 hover:text-white transition-colors">
              View all holdings
            </Link>
          </div>
          <div className="card-body divide-y divide-white/[0.06]">
            {portfolio.holdings.map((holding: any, index: number) => (
              <div key={index} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between text-sm">
                <div>
                  <span className="font-medium text-zinc-200">{holding.asset_name}</span>
                  <span className="ml-2 text-xs font-mono text-zinc-500">{holding.asset_symbol}</span>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <span className="text-zinc-100 font-medium">
                    ₹{holding.current_value?.toLocaleString('en-IN')}
                  </span>
                  <span
                    className={`text-xs ml-3 ${
                      holding.unrealized_pnl_pct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {holding.unrealized_pnl_pct >= 0 ? '+' : ''}
                    {holding.unrealized_pnl_pct?.toFixed(2)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
