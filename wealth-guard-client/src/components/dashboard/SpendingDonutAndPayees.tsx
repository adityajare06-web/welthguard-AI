import { useMemo, useState } from 'react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

interface SpendingDonutAndPayeesProps {
  transactions: any[]
}

const PALETTE = [
  '#ec4899',
  '#10b981',
  '#8b5cf6',
  '#3b82f6',
  '#14b8a6',
  '#ef4444',
  '#06b6d4',
  '#f97316',
]

const SAMPLE_CATEGORIES = [
  { name: 'Housing & Rent', value: 45000, color: '#f59e0b' },
  { name: 'Groceries', value: 18500, color: '#10b981' },
  { name: 'Shopping & Lifestyle', value: 14200, color: '#ec4899' },
  { name: 'Bills & Utilities', value: 11800, color: '#8b5cf6' },
  { name: 'Food & Dining', value: 9400, color: '#f97316' },
  { name: 'Transport & Fuel', value: 6800, color: '#3b82f6' },
]

const SAMPLE_PAYEES = [
  { name: 'Groww Mutual Funds', amount: 50000, txns: 3, type: 'investment' },
  { name: 'Prestige Estates Rent', amount: 35000, txns: 1, type: 'expense' },
  { name: 'Swiggy & Zomato', amount: 9400, txns: 12, type: 'expense' },
  { name: 'BESCOM & ACT Fibernet', amount: 6200, txns: 2, type: 'expense' },
  { name: 'BigBasket Daily', amount: 8100, txns: 6, type: 'expense' },
  { name: 'Zerodha Broking', amount: 25000, txns: 2, type: 'investment' },
]

export function SpendingDonutAndPayees({ transactions }: SpendingDonutAndPayeesProps) {
  const [payeeFilter, setPayeeFilter] = useState<'all' | 'expense' | 'investment'>('all')

  const { categoryData, totalSpend, isSample } = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense')
    if (expenses.length === 0) {
      const sum = SAMPLE_CATEGORIES.reduce((s, c) => s + c.value, 0)
      return { categoryData: SAMPLE_CATEGORIES, totalSpend: sum, isSample: true }
    }

    const grouped: Record<string, number> = {}
    expenses.forEach((t) => {
      const label = String(t.category || 'other_expense')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
      grouped[label] = (grouped[label] || 0) + Number(t.amount || 0)
    })

    const sorted = Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, value], idx) => ({
        name,
        value,
        color: PALETTE[idx % PALETTE.length],
      }))

    const sum = sorted.reduce((s, c) => s + c.value, 0)
    return { categoryData: sorted, totalSpend: sum, isSample: false }
  }, [transactions])

  const payees = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense')
    if (expenses.length === 0) {
      return SAMPLE_PAYEES.filter((p) => payeeFilter === 'all' || p.type === payeeFilter)
    }

    const grouped: Record<string, { amount: number; txns: number; type: string }> = {}
    expenses.forEach((t) => {
      const key = String(t.description || t.category || 'Merchant').trim()
      if (!grouped[key]) {
        grouped[key] = {
          amount: 0,
          txns: 0,
          type: String(t.category || '').includes('sip') || String(t.category || '').includes('stock')
            ? 'investment'
            : 'expense',
        }
      }
      grouped[key].amount += Number(t.amount || 0)
      grouped[key].txns += 1
    })

    return Object.entries(grouped)
      .map(([name, v]) => ({ name, ...v }))
      .filter((p) => payeeFilter === 'all' || p.type === payeeFilter)
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6)
  }, [transactions, payeeFilter])

  const maxPayee = Math.max(...payees.map((p) => p.amount), 1)

  const formatCompact = (n: number) => {
    if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`
    if (n >= 1000) return `₹${Math.round(n / 1000)}K`
    return `₹${n.toLocaleString('en-IN')}`
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Spending by Category Donut + Table Legend */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Spending by Category
            </p>
            <h4 className="text-sm font-semibold text-white mt-0.5">Where it went</h4>
          </div>
          {isSample && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.05] text-zinc-400 border border-white/[0.08]">
              Sample Preview
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative w-40 h-40 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={68}
                  paddingAngle={2}
                  stroke="none"
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any) => `₹${Number(val).toLocaleString('en-IN')}`}
                  contentStyle={{
                    backgroundColor: '#11141B',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f4f4f5',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-sm font-mono font-semibold text-white tabular-nums">
                {formatCompact(totalSpend)}
              </span>
              <span className="text-[10px] text-zinc-500">total</span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {categoryData.map((cat) => {
              const pct = totalSpend > 0 ? Math.round((cat.value / totalSpend) * 100) : 0
              return (
                <div key={cat.name} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-zinc-300 truncate">{cat.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5 font-mono tabular-nums shrink-0">
                    <span className="text-zinc-100">₹{cat.value.toLocaleString('en-IN')}</span>
                    <span className="text-zinc-500 w-8 text-right">{pct}%</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Right: Top Outbound Beneficiaries Ranked Progress Bars */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Payees &amp; Merchants
            </p>
            <h4 className="text-sm font-semibold text-white mt-0.5">Top Outbound Beneficiaries</h4>
          </div>

          <div className="inline-flex rounded-lg bg-[#0D1016] border border-white/[0.08] p-0.5 text-[11px]">
            {(['all', 'expense', 'investment'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPayeeFilter(tab)}
                className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                  payeeFilter === tab
                    ? 'bg-white/[0.08] text-white font-medium'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3.5">
          {payees.length > 0 ? (
            payees.map((p) => {
              const widthPct = Math.max(4, Math.round((p.amount / maxPayee) * 100))
              return (
                <div key={p.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-zinc-200 truncate max-w-[55%]">{p.name}</span>
                    <div className="font-mono tabular-nums">
                      <span className="text-white font-medium">
                        ₹{p.amount.toLocaleString('en-IN')}
                      </span>
                      <span className="text-zinc-500 ml-1.5 text-[11px]">
                        ({p.txns} {p.txns === 1 ? 'txn' : 'txns'})
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: p.type === 'investment' ? '#10b981' : '#f59e0b',
                      }}
                    />
                  </div>
                </div>
              )
            })
          ) : (
            <p className="py-10 text-center text-xs text-zinc-500">
              No outbound beneficiaries for this filter.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
