import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import { AlertCircle, CheckCircle2, Plus, RefreshCw, TrendingUp } from 'lucide-react'

function extractErr(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || String(d)).join(', ')
  }
  return detail || err?.response?.data?.error?.message || fallback
}

export function Portfolio() {
  const { user } = useAuth()
  const [holdingForm, setHoldingForm] = useState({
    symbol: '',
    name: '',
    type: 'stock',
    quantity: '',
    price: '',
    platform: 'manual',
  })
  const [msg, setMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')
  const { triggerBurst, ParticleLayer } = useParticleBurst()

  const { data: portfolios } = useQuery({
    queryKey: ['portfolios', user?.id],
    queryFn: () => api.getPortfolios(),
    enabled: !!user,
  })

  const { data: holdings, isLoading: holdingsLoading, refetch: refetchHoldings } = useQuery({
    queryKey: ['holdings', user?.id],
    queryFn: () => api.getPortfolioAllocation(),
    enabled: !!user,
  })

  const addHoldingMutation = useMutation({
    mutationFn: (data: any) => api.addHolding(portfolios?.[0]?.id || 'default', data),
    onSuccess: () => {
      refetchHoldings()
      setHoldingForm({ symbol: '', name: '', type: 'stock', quantity: '', price: '', platform: 'manual' })
      setErrMsg('')
      setMsg('Holding added to portfolio.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to add holding.'))
    },
  })

  const deleteHoldingMutation = useMutation({
    mutationFn: (holdingId: string) => api.deleteHolding(portfolios?.[0]?.id || 'default', holdingId),
    onSuccess: () => {
      refetchHoldings()
    },
    onError: (err: any) => {
      setErrMsg(extractErr(err, 'Failed to delete holding.'))
    },
  })

  const syncPricesMutation = useMutation({
    mutationFn: () => api.syncPortfolioPrices(),
    onSuccess: (res: any) => {
      refetchHoldings()
      setErrMsg('')
      setMsg(`Synced live prices for ${res?.updated_count ?? 0} of ${res?.total_holdings ?? 0} holdings.`)
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to sync live prices.'))
    },
  })

  if (holdingsLoading) {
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

  const holdingList: any[] = Array.isArray(holdings) ? holdings : []
  const totalValue = holdingList.reduce((sum, h) => sum + Number(h.current_value || 0), 0)
  const totalInvested = holdingList.reduce((sum, h) => sum + Number(h.total_invested || 0), 0)
  const totalPnl = totalValue - totalInvested

  return (
    <div className="space-y-6">
      <ParticleLayer />
      <div className="card card-glow p-5">
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
          Equities, Mutual Funds &amp; Live LTP
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-white [.light_&]:text-neutral-950 mt-1">
          Portfolio
        </h2>
        <p className="text-sm text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
          Track equity, mutual fund, and digital asset holdings in real time.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card card-glow p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-400">
            <span>Current Value</span>
            <TrendingUp className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="stat-value text-white">₹{totalValue.toLocaleString('en-IN')}</p>
        </div>
        <div className="card card-glow p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">Total Invested</span>
          <p className="stat-value text-zinc-200">₹{totalInvested.toLocaleString('en-IN')}</p>
        </div>
        <div className="card card-glow p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">Unrealized P&amp;L</span>
          <p className={`stat-value ${totalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {totalPnl >= 0 ? '+' : '-'}₹{Math.abs(totalPnl).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {errMsg && (
        <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Holdings Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="text-sm font-semibold text-white">Holdings</h3>
            <p className="text-xs text-zinc-500 mt-0.5">{holdingList.length} positions</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => syncPricesMutation.mutate()}
              disabled={syncPricesMutation.isPending}
              className="btn-secondary py-1.5 px-3 text-xs"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>{syncPricesMutation.isPending ? 'Syncing...' : 'Sync Live Prices'}</span>
            </button>
            <button
              type="button"
              onClick={() => refetchHoldings()}
              className="btn-outline py-1.5 px-3 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>
        <div className="p-0">
          {holdingList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Type</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Avg Price</th>
                    <th className="text-right">Current Value</th>
                    <th className="text-right">P&amp;L</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {holdingList.map((h: any) => (
                    <tr key={h.id}>
                      <td className="font-medium text-white">
                        {h.asset_name}{' '}
                        <span className="font-mono text-zinc-500 ml-1">({h.asset_symbol})</span>
                      </td>
                      <td>
                        <span className="badge bg-white/[0.06] text-zinc-300 border border-white/[0.08] uppercase text-[10px]">
                          {String(h.asset_type || 'stock').replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="text-right font-mono text-zinc-300 tabular-nums">{h.quantity}</td>
                      <td className="text-right font-mono text-zinc-300 tabular-nums">
                        ₹{Number(h.avg_buy_price || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="text-right font-mono text-emerald-400 font-medium tabular-nums">
                        ₹{Number(h.current_value || 0).toLocaleString('en-IN')}
                      </td>
                      <td
                        className={`text-right font-mono tabular-nums ${
                          Number(h.unrealized_pnl || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {Number(h.unrealized_pnl_pct || 0).toFixed(2)}%
                      </td>
                      <td className="text-right">
                        <HoldToConfirmButton
                          iconOnly
                          onConfirm={() => deleteHoldingMutation.mutate(h.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No holdings yet"
              description="Add stocks, mutual funds, crypto, or ETFs below to build your portfolio."
            />
          )}
        </div>
      </div>

      {/* Add Holding Form */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Add New Holding</h3>
        </div>
        <div className="card-body">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addHoldingMutation.mutate({
                asset_symbol: holdingForm.symbol,
                asset_name: holdingForm.name,
                asset_type: holdingForm.type,
                quantity: parseFloat(holdingForm.quantity || '0'),
                avg_buy_price: parseFloat(holdingForm.price || '0'),
                platform: holdingForm.platform,
              })
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Symbol</label>
                <input
                  className="input font-mono uppercase"
                  placeholder="e.g. RELIANCE"
                  value={holdingForm.symbol}
                  onChange={(e) => setHoldingForm({ ...holdingForm, symbol: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Asset Name</label>
                <input
                  className="input"
                  placeholder="e.g. Reliance Industries Ltd."
                  value={holdingForm.name}
                  onChange={(e) => setHoldingForm({ ...holdingForm, name: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Asset Type</label>
                <select
                  className="input"
                  value={holdingForm.type}
                  onChange={(e) => setHoldingForm({ ...holdingForm, type: e.target.value })}
                >
                  <option value="stock">Stock</option>
                  <option value="mutual_fund">Mutual Fund</option>
                  <option value="etf">ETF</option>
                  <option value="crypto">Crypto</option>
                  <option value="gold">Gold</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Quantity</label>
                <input
                  className="input font-mono"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  placeholder="10"
                  value={holdingForm.quantity}
                  onChange={(e) => setHoldingForm({ ...holdingForm, quantity: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Avg Buy Price (₹)</label>
                <input
                  className="input font-mono"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="2450"
                  value={holdingForm.price}
                  onChange={(e) => setHoldingForm({ ...holdingForm, price: e.target.value })}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary w-full py-2.5"
              disabled={addHoldingMutation.isPending}
            >
              <Plus className="w-4 h-4" />
              <span>{addHoldingMutation.isPending ? 'Saving...' : 'Add Holding'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Portfolio
