import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'
import { Sparkles } from 'lucide-react'
import { clsx } from 'clsx'

export function Portfolio() {
  const { user } = useAuth()
  const [holdingForm, setHoldingForm] = useState({ symbol: '', name: '', type: 'stock', quantity: '', price: '', platform: 'manual' })

  // Queries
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

  // Mutations
  const addHoldingMutation = useMutation({
    mutationFn: (data: any) => api.addHolding(portfolios?.[0]?.id || 'default', data),
    onSuccess: () => {
      refetchHoldings()
      setHoldingForm({ symbol: '', name: '', type: 'stock', quantity: '', price: '', platform: 'manual' })
    },
  })

  const deleteHoldingMutation = useMutation({
    mutationFn: (holdingId: string) => api.deleteHolding(portfolios?.[0]?.id || 'default', holdingId),
    onSuccess: () => { refetchHoldings() },
  })

  if (holdingsLoading) return <LoadingSpinner fullScreen />

  return (
    <div className="space-y-6 bg-[#090B10]">
      {/* Holdings Table */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header rounded-xl rounded-ml-none border-b border-slate-800/60 px-5 py-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400 fill-sky-400" /> Holdings
          </h3>
          <button className="btn btn-sm text-sky-400 text-xs hover:text-sky-300">Refresh</button>
        </div>
        <div className="card-body p-4 pt-0">
          {holdings?.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs text-slate-300">
                <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                  <tr>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Asset</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Type</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Qty</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Avg Price</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Current Value</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">P&L</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((h: any, i: number) => (
                    <tr key={i}>
                      <td className="font-medium text-slate-100 px-4 py-3">{h.asset_name} ({h.asset_symbol})</td>
                      <td><span className="text-[9px] px-2 py-1 rounded font-semibold bg-emerald-500/20 text-emerald-400 uppercase tracking-wider">{h.asset_type}</span></td>
                      <td className="px-4 py-3 font-mono text-slate-300">{h.quantity}</td>
                      <td className="px-4 py-3 font-mono text-slate-300">₹{h.avg_buy_price?.toLocaleString()}</td>
                      <td className="font-medium text-emerald-400 px-4 py-3 font-mono">₹{h.current_value?.toLocaleString()}</td>
                      <td className={h.unrealized_pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {h.unrealized_pnl_pct.toFixed(2)}%
                      </td>
                      <td>
                        <button onClick={() => deleteHoldingMutation.mutate(h.id)} className="text-xs text-sky-400 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className={clsx('empty-state p-6 text-center')}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20" className="w-8 h-8 text-slate-500 mx-auto stroke-current stroke-1.5"><path d="M6 8l4 4 4-4"/></svg>
              <h4 className="empty-state-title text-sm font-medium text-slate-300 mb-2">No Holdings Yet</h4>
              <p className="empty-state-description text-xs text-slate-500 dark:text-gray-400">
                Add stocks, mutual funds, crypto, or ETFs to see your portfolio allocation.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add Holding Form */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header rounded-xl rounded-ml-none border-b border-slate-800/60 px-5 py-3">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-sky-400 fill-sky-400" /> Add New Holding
          </h3>
        </div>
        <div className="card-body p-5">
          <form onSubmit={(e) => {
            e.preventDefault()
            addHoldingMutation.mutate({
              asset_symbol: holdingForm.symbol,
              asset_name: holdingForm.name,
              asset_type: holdingForm.type,
              quantity: parseFloat(holdingForm.quantity || '0'),
              avg_buy_price: parseFloat(holdingForm.price || '0'),
              platform: holdingForm.platform,
            })
          }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="Symbol (e.g. RELIANCE)" value={holdingForm.symbol} onChange={(e) => setHoldingForm({...holdingForm, symbol: e.target.value})} required />
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="Name" value={holdingForm.name} onChange={(e) => setHoldingForm({...holdingForm, name: e.target.value})} required />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <select className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" value={holdingForm.type} onChange={(e) => setHoldingForm({...holdingForm, type: e.target.value})}>
                <option value="stock">Stock</option>
                <option value="mutual_fund">Mutual Fund</option>
                <option value="crypto">Crypto</option>
              </select>
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="Quantity" value={holdingForm.quantity} onChange={(e) => setHoldingForm({...holdingForm, quantity: e.target.value})} required />
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="Avg Buy Price" value={holdingForm.price} onChange={(e) => setHoldingForm({...holdingForm, price: e.target.value})} required />
            </div>

            <button type="submit" className="btn btn-primary rounded-xl py-2.5 w-full flex items-center justify-center disabled:opacity-50" disabled={addHoldingMutation.isPending}>
              {addHoldingMutation.isPending ? 'Saving...' : 'Add Holding'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default Portfolio