import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import { AlertCircle, CheckCircle2, Plus, Target } from 'lucide-react'

function extractErr(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || String(d)).join(', ')
  }
  return detail || err?.response?.data?.error?.message || fallback
}

export function Investments() {
  const { user } = useAuth()
  const [goalForm, setGoalForm] = useState({
    name: '',
    target_amount: '',
    target_date: '',
    type: 'retirement',
  })
  const [msg, setMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')
  const { triggerBurst, ParticleLayer } = useParticleBurst()

  const { data: fdRecommendations } = useQuery({
    queryKey: ['fd', user?.id],
    queryFn: () => api.getFDRecommendations(),
  })
  const { data: sipRecommendations } = useQuery({
    queryKey: ['sip', user?.id],
    queryFn: () => api.getSIPRecommendations(),
  })
  const { data: stockRecommendations } = useQuery({
    queryKey: ['stock', user?.id],
    queryFn: () => api.getStockRecommendations(),
  })
  const { data: investmentGoals, isLoading: goalsLoading, refetch: refetchGoals } = useQuery({
    queryKey: ['goals', user?.id],
    queryFn: () => api.getInvestmentGoals(),
    enabled: !!user,
  })

  const addGoalMutation = useMutation({
    mutationFn: (data: any) => api.createInvestmentGoal(data),
    onSuccess: () => {
      refetchGoals()
      setGoalForm({ name: '', target_amount: '', target_date: '', type: 'retirement' })
      setErrMsg('')
      setMsg('Investment goal saved.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to save investment goal.'))
    },
  })

  if (goalsLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton />
        <TableSkeleton rows={5} />
      </div>
    )
  }

  const goalList: any[] = Array.isArray(investmentGoals) ? investmentGoals : []
  const fdList: any[] = Array.isArray(fdRecommendations) ? fdRecommendations : []
  const sipList: any[] = Array.isArray(sipRecommendations) ? sipRecommendations : []
  const stockList: any[] = Array.isArray(stockRecommendations) ? stockRecommendations : []

  return (
    <div className="space-y-6">
      <ParticleLayer />
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">Investments &amp; Goals</h2>
        <p className="text-sm text-zinc-400 mt-0.5">
          Plan long-term financial targets and review curated FD, SIP, and equity ideas.
        </p>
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

      {/* Add Investment Goal Form */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-400" /> Add Investment Goal
          </h3>
        </div>
        <div className="card-body">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addGoalMutation.mutate({
                name: goalForm.name,
                target_amount: parseFloat(goalForm.target_amount || '0'),
                target_date: goalForm.target_date,
                type: goalForm.type,
              })
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Goal Name</label>
                <input
                  className="input"
                  placeholder="e.g. Early Retirement"
                  value={goalForm.name}
                  onChange={(e) => setGoalForm({ ...goalForm, name: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Goal Type</label>
                <select
                  className="input"
                  value={goalForm.type}
                  onChange={(e) => setGoalForm({ ...goalForm, type: e.target.value })}
                >
                  <option value="retirement">Retirement</option>
                  <option value="child_education">Child Education</option>
                  <option value="house_purchase">House Purchase</option>
                  <option value="emergency_fund">Emergency Fund</option>
                  <option value="wealth_creation">Wealth Creation</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Target Amount (₹)</label>
                <input
                  className="input font-mono"
                  type="number"
                  min="1"
                  placeholder="5000000"
                  value={goalForm.target_amount}
                  onChange={(e) => setGoalForm({ ...goalForm, target_amount: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-zinc-400 block mb-1.5">Target Date</label>
                <input
                  className="input font-mono"
                  type="date"
                  value={goalForm.target_date}
                  onChange={(e) => setGoalForm({ ...goalForm, target_date: e.target.value })}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn-primary w-full py-2.5" disabled={addGoalMutation.isPending}>
              <Plus className="w-4 h-4" />
              <span>{addGoalMutation.isPending ? 'Saving...' : 'Save Goal'}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Goals Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">My Investment Goals</h3>
          <span className="text-xs font-mono text-zinc-500">{goalList.length} goals</span>
        </div>
        <div className="p-0">
          {goalList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Goal</th>
                    <th>Category</th>
                    <th className="text-right">Target</th>
                    <th className="text-right">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {goalList.map((g: any, i: number) => (
                    <tr key={g.id || i}>
                      <td className="font-medium text-white">{g.name}</td>
                      <td className="capitalize text-zinc-400">{String(g.type || '').replace(/_/g, ' ')}</td>
                      <td className="text-right font-mono text-emerald-400 tabular-nums">
                        ₹{Number(g.target_amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="text-right font-mono text-zinc-400">
                        {new Date(g.target_date).toLocaleDateString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Target}
              title="No investment goals yet"
              description="Add a financial target above to start planning your long-term milestones."
            />
          )}
        </div>
      </div>

      {/* Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white">Fixed Deposits</h3>
          </div>
          <div className="card-body space-y-2.5">
            {fdList.length > 0 ? (
              fdList.slice(0, 5).map((item: any, idx: number) => (
                <div key={idx} className="p-3 rounded-lg border border-white/[0.06] bg-[#0D1016] text-xs flex items-center justify-between">
                  <div>
                    <div className="font-medium text-zinc-100">{item.bank_name || item.name}</div>
                    <div className="text-zinc-500 mt-0.5">{item.tenure}</div>
                  </div>
                  <span className="font-mono text-emerald-400 font-semibold">{item.interest_rate}%</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center py-4">No FD recommendations available.</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white">SIP Mutual Funds</h3>
          </div>
          <div className="card-body space-y-2.5">
            {sipList.length > 0 ? (
              sipList.slice(0, 5).map((item: any, idx: number) => (
                <div key={idx} className="p-3 rounded-lg border border-white/[0.06] bg-[#0D1016] text-xs flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-medium text-zinc-100 truncate">{item.fund_name || item.name}</div>
                    <div className="text-zinc-500 mt-0.5">{item.fund_category}</div>
                  </div>
                  <span className="font-mono text-emerald-400 font-semibold shrink-0">
                    {item.expected_return_3y || item.expected_return_1y}%
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center py-4">No SIP recommendations available.</p>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white">Equity Picks</h3>
          </div>
          <div className="card-body space-y-2.5">
            {stockList.length > 0 ? (
              stockList.slice(0, 5).map((item: any, idx: number) => (
                <div key={idx} className="p-3 rounded-lg border border-white/[0.06] bg-[#0D1016] text-xs flex items-center justify-between">
                  <div>
                    <div className="font-medium text-zinc-100 font-mono">{item.symbol}</div>
                    <div className="text-zinc-500 mt-0.5 truncate max-w-[160px]">{item.name}</div>
                  </div>
                  <span className="font-mono text-zinc-200 font-semibold">
                    ₹{Number(item.current_price || 0).toLocaleString('en-IN')}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-500 text-center py-4">No stock recommendations available.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Investments
