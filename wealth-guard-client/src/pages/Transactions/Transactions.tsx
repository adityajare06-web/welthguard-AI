import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'
import { clsx } from 'clsx'

export function Transactions() {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    type: 'expense' as 'income' | 'expense',
    category: 'other',
    amount: '',
    description: '',
    account_id: '',
    date: new Date().toISOString().split('T')[0],
  })
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  // Queries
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

  // Mutations
  const createTransactionMutation = useMutation({
    mutationFn: (data: any) => api.createTransaction(data),
    onSuccess: () => {
      refetchTransactions()
      setFormData({ type: 'expense', category: 'other', amount: '', description: '', account_id: '', date: new Date().toISOString().split('T')[0] })
      setSuccessMsg('Transaction added!')
      setErrorMsg('')
    },
    onError: () => {
      setErrorMsg('Failed to add transaction.')
    },
  })

  const deleteTransactionMutation = useMutation({
    mutationFn: (id: string) => api.deleteTransaction(id),
    onSuccess: () => {
      refetchTransactions()
    },
  })

  if (transactionsLoading) {
    return <LoadingSpinner fullScreen />
  }

  // Computed values
  const totalIncome = transactions?.filter((t: any) => t.type === 'income')
    .reduce((sum: number, t: any) => sum + t.amount, 0) || 0

  const totalExpense = transactions?.filter((t: any) => t.type === 'expense')
    .reduce((sum: number, t: any) => sum + t.amount, 0) || 0

  const categoryBreakdown = transactions?.reduce(
    (acc: any, t: any) => {
      const cat = t.category || 'Other'
      acc[cat] = (acc[cat] || 0) + t.amount
      return acc
    },
    {} as any,
  ) || {}

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')
    if (!parseFloat(formData.amount)) {
      setErrorMsg('Please enter a valid amount.')
      return
    }
    createTransactionMutation.mutate({
      type: formData.type,
      category: formData.category,
      amount: parseFloat(formData.amount),
      description: formData.description,
      date: formData.date,
      account_id: formData.account_id || undefined,
    })
  }

  return (
    <div className="space-y-6 bg-[#090B10]">
      {/* Alerts */}
      {errorMsg && (
        <div className="p-3 rounded-xl rounded-ltr-none border border-rose-500/40 bg-rose-500/10 text-rose-300 text-xs flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" className="fill-current"><path fill="#ef4444" d="M10.29 3.86l2.83 2.83a5.96 5.96 0 0 1 0 8.42 5.95 5.95 0 0 1-8.42 0l-2.83-2.83a5.96 5.96 0 0 1 0-8.42Zm5.74 3.61a1 1 0 1 1-1.42 1.42l2.19 2.19.7 1.4a.75.75 0 0 0 .66-.2l1.5-1.35a.75.75 0 0 0-.15-.86l-2.19-2.19L16 5.73l2.84 2.84Zm3.5-4.28a1 1 0 0 0 0 2.83l-1.61.67.67-1.61a.75.75 0 0 0-.2-.66l-1.5-1.35.67-1.61a1 1 0 0 0-.86-.15Zm-2.16 1.78a1 1 0 1 0 0 2.22l.7.7a.75.75 0 0 0 .57.12l1.5-1.13.7.7a.75.75 0 0 0 .57.12l-1.13 1.5.7a.75.75 0 0 0 .12.57.75.75 0 0 0 .12-.57l-1.5 1.13.7-.7a.75.75 0 0 0-.12-.57.75.75 0 0 0-.57-.12ZM7.76 2.18a.75.75 0 0 1 .37.93l-.55 1.06h.88l-.37 1.06a.75.75 0 0 1-.66.2l-.88-.37 1.06-.55a.75.75 0 0 1 .2-.66Zm1.48 3.35a.75.75 0 0 1 .37.93L8.65 3.32l-.55 1.06h.88l-.37 1.06a.75.75 0 0 1-.66.2l-.88-.37 1.06-.55a.75.75 0 0 1 .2-.66Zm4.01 1.78a.75.75 0 0 1 .37.93l-.55 1.06h.88l-.37 1.06a.75.75 0 0 1-.66.2l-.88-.37 1.06-.55a.75.75 0 0 1 .2-.66Zm4.06-6.11a.75.75 0 0 1 .37.93l-.55 1.06h.88l-.37 1.06a.75.75 0 0 1-.66.2l-.88-.37 1.06-.55a.75.75 0 0 1 .2-.66Zm5.46 3.61a1 1 0 1 1-1.42 1.42l2.19 2.19.7 1.4a.75.75 0 0 0 .66-.2l1.5-1.35a.75.75 0 0 0-.15-.86l-2.19-2.19L16 5.73l2.84 2.84Zm-.42 13.97a1 1 0 1 1-1.42 1.42l2.19 2.19.7 1.4a.75.75 0 0 0 .66-.2l1.5-1.35a.75.75 0 0 0-.15-.86l-2.19-2.19L16 5.73l2.84 2.84Zm3.5-11.26a1 1 0 1 1 0 2.83l-1.61.67.67-1.61a.75.75 0 0 0-.2-.66l-1.5-1.35.67-1.61a1 1 0 1 0-.86-.15Zm-3.5 7.16a1 1 0 1 1-1.42 1.42l2.19 2.19.7 1.4a.75.75 0 0 0 .66-.2l1.5-1.35a.75.75 0 0 0-.15-.86l-2.19-2.19L16 5.73l2.84 2.84Zm1.92 8.32a.75.75 0 0 1 .37.93l-.55 1.06h.88l-.37 1.06a.75.75 0 0 1-.66.2l-.88-.37 1.06-.55a.75.75 0 0 1 .2-.66Z"/></svg>
          <span className="font-medium">There was an error. Please try again.</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3 rounded-xl rounded-ltr-none border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs flex items-center gap-3">
          <svg width="16" height="16" viewBox="0 0 24 24" className="fill-current"><path fill="#22c55e" d="M12 6.55l2.26 2.26a1.96 1.96 0 0 0 .07-.67l-2.83-2.83a1.96 1.96 0 0 0-.66-.2l-1.5 1.35a1.96 1.96 0 0 0 .15.86l2.19 2.19Zm0-9.24a5.96 5.96 0 0 1 7.67 5.98l-.38-.38a6 6 0 0 1-.52-.83l-2.17 2.17ZM3.12 2.53l.38.38a6 6 0 0 1 .52.83l2.17 2.17Z"/></svg>
          <span className="font-medium">Transaction added successfully!</span>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card rounded-xl">
          <div className="card-header text-xs uppercase tracking-wider text-gray-400">
            <h3 className="text-sm font-medium text-slate-300">Total Income</h3>
          </div>
          <div className="card-body">
            <p className="stat-value text-primary-600 font-black">{totalIncome.toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>

        <div className="card rounded-xl">
          <div className="card-header text-xs uppercase tracking-wider text-gray-400">
            <h3 className="text-sm font-medium text-slate-300">Total Expense</h3>
          </div>
          <div className="card-body">
            <p className="stat-value text-danger-600 font-black">{totalExpense.toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>

        <div className="card rounded-xl">
          <div className="card-header text-xs uppercase tracking-wider text-gray-400">
            <h3 className="text-sm font-medium text-slate-300">Net Saving</h3>
          </div>
          <div className="card-body">
            <p className="stat-value text-primary-600 font-black font-bold">{(totalIncome - totalExpense).toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>

        <div className="card rounded-xl">
          <div className="card-header text-xs uppercase tracking-wider text-gray-400">
            <h3 className="text-sm font-medium text-slate-300">Categories</h3>
          </div>
          <div className="card-body text-xs text-gray-400">
            {Object.keys(categoryBreakdown).length} categories
          </div>
        </div>
      </div>

      {/* Add Transaction Form */}
      <div className="card rounded-xl p-6">
        <div className="card-header text-xs uppercase tracking-wider text-gray-400 mb-4">
          <h3 className="font-bold text-white">Add Transaction</h3>
        </div>
        <div className="card-body space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Transaction Type</label>
                <select
                  className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                >
                  <option value="income">Income (Salary, Bonus, etc.)</option>
                  <option value="expense">Expense (Food, Bills, etc.)</option>
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Category</label>
                <select
                  className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                >
                  {formData.type === 'income' ? (
                    <>
                      <option value="salary">Salary</option>
                      <option value="freelance">Freelance</option>
                      <option value="business">Business</option>
                      <option value="dividends">Dividends</option>
                      <option value="interest">Interest</option>
                      <option value="capital_gains">Capital Gains</option>
                      <option value="rental_income">Rental Income</option>
                      <option value="gift">Gift</option>
                      <option value="other">Other</option>
                    </>
                  ) : (
                    <>
                      <option value="food">Food & Dining</option>
                      <option value="transportation">Transportation</option>
                      <option value="housing">Housing & Rent</option>
                      <option value="utilities">Utilities</option>
                      <option value="shopping">Shopping</option>
                      <option value="entertainment">Entertainment</option>
                      <option value="education">Education</option>
                      <option value="healthcare">Healthcare</option>
                      <option value="travel">Travel</option>
                      <option value="subscriptions">Subscriptions</option>
                      <option value="taxes">Taxes</option>
                      <option value="other">Other</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Amount (₹)</label>
                <input
                  className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  min="0"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 block mb-1">Date</label>
                <input
                  className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-slate-400 block mb-1">Description</label>
              <input
                className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                type="text"
                placeholder="e.g., Monthly salary from XYZ Corp"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="flex gap-3 mt-3 pt-3 border-t border-slate-800/50">
              <button
                type="submit"
                className="btn btn-primary rounded-xl py-2.5 flex-1 flex items-center justify-center disabled:opacity-50"
                disabled={createTransactionMutation.isPending}
              >
                {createTransactionMutation.isPending ? 'Adding...' : 'Add Transaction'}
              </button>
              <button
                type="button"
                onClick={() => setFormData({ type: 'expense', category: 'other', amount: '', description: '', account_id: '', date: new Date().toISOString().split('T')[0] })}
                className="btn btn-outline rounded-xl py-2.5 flex-1 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
              >
                Clear
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card rounded-xl p-0">
        <div className="card-header flex justify-between border-b border-slate-800/50">
          <h3 className="text-lg font-medium text-white">Recent Transactions</h3>
          <button
            className="btn btn-sm btn-outline text-sm text-primary-600 hover:text-primary-400"
            onClick={() => refetchTransactions}
          >
            Refresh
          </button>
        </div>
        <div className="card-body p-4 pt-0 overflow-x-auto">
          {transactions && transactions.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Date</th>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Type</th>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Category</th>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Description</th>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Amount</th>
                    <th className="px-4 py-3 text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800/50">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions
                    .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
                    .slice(0, 20)
                    .map((t: any, index: number) => (
                      <tr key={index}>
                        <td className="px-4 py-2 text-slate-300 font-medium">{new Date(t.date).toLocaleDateString()}</td>
                        <td className="px-4 py-2 text-slate-300">
                          {t.type === 'income' ? (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-emerald-500/30 text-emerald-400 rounded-label">Income</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-rose-500/30 text-rose-400 rounded-label">Expense</span>
                          )}
                        </td>
                        <td className="px-4 py-2 text-slate-300">{t.category}</td>
                        <td className="px-4 py-2 text-slate-300 truncate max-w-xs">{t.description}</td>
                        <td className="px-4 py-2 text-slate-300 font-medium">
                          {t.type === 'income'
                            ? `+₹${t.amount.toLocaleString()}`
                            : `-₹${t.amount.toLocaleString()}`}
                        </td>
                        <td>
                          <button
                            onClick={() => deleteTransactionMutation.mutate(t.id)}
                            className="text-xs text-sky-400 hover:underline"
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
            <div className={clsx('empty-state p-8 text-center')}>
              <div className="empty-state-icon mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 20" className="w-12 h-12 mx-auto"><path stroke="#bae6fd" stroke-width="1.5" d="M6 8l4 4 4-4"/></svg>
              </div>
              <h4 className="empty-state-title text-lg font-medium text-white mb-2">No Transactions Yet</h4>
              <p className="empty-state-description text-sm text-gray-500 dark:text-gray-400 mb-6">
                Add your first salary, expense, or investment.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Transactions