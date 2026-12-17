import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'

export function Investments() {
  const { user } = useAuth()
  const [goalForm, setGoalForm] = useState({ name: '', target_amount: '', target_date: '', type: 'retirement' })
  const [msg, setMsg] = useState('')

  // Queries
  const { data: fdRecommendations, refetch: refetchFD } = useQuery({ queryKey: ['fd', user?.id], queryFn: () => api.getFDRecommendations() })
  const { data: sipRecommendations, refetch: refetchSIP } = useQuery({ queryKey: ['sip', user?.id], queryFn: () => api.getSIPRecommendations() })
  const { data: stockRecommendations, refetch: refetchStock } = useQuery({ queryKey: ['stock', user?.id], queryFn: () => api.getStockRecommendations() })
  const { data: investmentGoals, isLoading: goalsLoading, refetch: refetchGoals } = useQuery({
    queryKey: ['goals', user?.id],
    queryFn: () => api.getInvestmentGoals(),
    enabled: !!user,
  })

  // Mutations
  const addGoalMutation = useMutation({
    mutationFn: (data: any) => api.createInvestmentGoal(data),
    onSuccess: () => {
      refetchGoals()
      setGoalForm({ name: '', target_amount: '', target_date: '', type: 'retirement' })
      setMsg('Goal added successfully!')
    },
  })

  if (goalsLoading) return <LoadingSpinner fullScreen />

  return (
    <div className="space-y-6 bg-[#090B10]">
      {msg && (
        <div className="p-3 rounded-xl rounded-ltr-none border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs flex items-center gap-3 animate-fade-in">
          <span className="font-medium">{msg}</span>
        </div>
      )}

      {/* Add Investment Goal Form */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-header border-b border-slate-800/50 px-5 py-3">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <span className="text-sky-400">🎯</span> Add Investment Goal
          </h3>
        </div>
        <div className="card-body p-4">
          <form onSubmit={(e) => {
            e.preventDefault()
            addGoalMutation.mutate({
              name: goalForm.name,
              target_amount: parseFloat(goalForm.target_amount || '0'),
              target_date: goalForm.target_date,
              type: goalForm.type,
            })
          }} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="Goal Name (e.g. Retirement)" value={goalForm.name} onChange={(e) => setGoalForm({...goalForm, name: e.target.value})} required />
              <select className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" value={goalForm.type} onChange={(e) => setGoalForm({...goalForm, type: e.target.value})}>
                <option value="retirement">Retirement</option>
                <option value="child_education">Child Education</option>
                <option value="house_purchase">House Purchase</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="Target Amount (₹)" value={goalForm.target_amount} onChange={(e) => setGoalForm({...goalForm, target_amount: e.target.value})} required />
              <input className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="date" value={goalForm.target_date} onChange={(e) => setGoalForm({...goalForm, target_date: e.target.value})} required />
            </div>
            <button type="submit" className="btn btn-primary rounded-xl py-2.5 w-full flex items-center justify-center disabled:opacity-50" disabled={addGoalMutation.isPending}>
              {addGoalMutation.isPending ? 'Saving...' : 'Save Goal'}
            </button>
          </form>
        </div>
      </div>

      {/* Goals Table */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">My Investment Goals</h3>
        </div>
        <div className="card-body p-4 pt-0">
          {investmentGoals?.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs text-slate-300">
                <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                  <tr>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Goal</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Target</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {investmentGoals.map((g: any, i: number) => (
                    <tr key={i}>
                      <td className="font-medium px-4 py-3">{g.name}</td>
                      <td className="font-mono px-4 py-3">₹{g.target_amount?.toLocaleString()}</td>
                      <td className="px-4 py-3">{new Date(g.target_date).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state p-8 text-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20" className="w-10 h-10 mx-auto text-slate-500 stroke-current stroke-1.5"><path d="M6 8l4 4 4-4"/></svg>
              <h4 className="empty-state-title text-sm font-medium text-gray-400">No Goals Yet</h4>
              <p className="empty-state-description text-xs text-gray-500 dark:text-gray-400 mb-6">
                Start planning your financial future with your first investment goal.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Existing recommendations lists */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {[
          { title: 'Fixed Deposit Recommendations', data: fdRecommendations, refetch: refetchFD, color: 'sky' },
          { title: 'SIP Recommendations', data: sipRecommendations, refetch: refetchSIP, color: 'emerald' },
          { title: 'Stock Recommendations', data: stockRecommendations, refetch: refetchStock, color: 'rose' },
        ].map((section) => (
          <div key={section.title} className="card rounded-xl border border-slate-800/60">
            <div className="card-header border-b border-slate-800/50 px-4 py-3">
              <h3 className="text-base font-medium text-white">{section.title}</h3>
            </div>
            <div className="card-body p-3">
              {section.data && section.data.length > 0 ? (
                <div className="space-y-2">
                  {section.data.slice(0, 5).map((item: any, idx: number) => (
                    <div key={idx} className="p-2 rounded-lg border border-slate-800/40 bg-[#0A0D14] text-xs">
                      <div className="font-medium text-slate-100 mb-0.5">{item.name || item.fund_name || item.symbol}</div>
                      <div className="text-slate-400">{item.rate || item.expected_return || item.current_price}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-2">No recommendations available.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default Investments