import { useMemo, useState } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface CategoryTrendChartProps {
  transactions: any[]
}

const CAT_COLORS: Record<string, string> = {
  Food: '#f97316',
  Groceries: '#10b981',
  Shopping: '#ec4899',
  Bills: '#8b5cf6',
  Transport: '#3b82f6',
  Housing: '#f59e0b',
  Other: '#06b6d4',
}

const SAMPLE_DAYS = [
  { label: '4 Dec', Food: 850, Groceries: 1200, Shopping: 0, Bills: 1800, Transport: 450 },
  { label: '5 Dec', Food: 620, Groceries: 0, Shopping: 2400, Bills: 0, Transport: 320 },
  { label: '6 Dec', Food: 1100, Groceries: 950, Shopping: 0, Bills: 0, Transport: 600 },
  { label: '7 Dec', Food: 480, Groceries: 1600, Shopping: 1500, Bills: 0, Transport: 280 },
  { label: '8 Dec', Food: 920, Groceries: 0, Shopping: 0, Bills: 2200, Transport: 510 },
  { label: '9 Dec', Food: 1450, Groceries: 1100, Shopping: 3100, Bills: 0, Transport: 400 },
  { label: '10 Dec', Food: 700, Groceries: 800, Shopping: 0, Bills: 0, Transport: 350 },
  { label: '11 Dec', Food: 540, Groceries: 1400, Shopping: 900, Bills: 1100, Transport: 420 },
  { label: '12 Dec', Food: 1200, Groceries: 0, Shopping: 0, Bills: 0, Transport: 680 },
  { label: '13 Dec', Food: 880, Groceries: 1950, Shopping: 2100, Bills: 0, Transport: 390 },
  { label: '14 Dec', Food: 650, Groceries: 0, Shopping: 0, Bills: 1500, Transport: 260 },
  { label: '15 Dec', Food: 1320, Groceries: 1100, Shopping: 1800, Bills: 0, Transport: 490 },
  { label: '16 Dec', Food: 790, Groceries: 900, Shopping: 0, Bills: 0, Transport: 310 },
  { label: '17 Dec', Food: 960, Groceries: 1300, Shopping: 1400, Bills: 850, Transport: 440 },
]

function normalizeCat(raw: string): string {
  const s = (raw || '').toLowerCase()
  if (s.includes('food')) return 'Food'
  if (s.includes('shop')) return 'Shopping'
  if (s.includes('util') || s.includes('sub') || s.includes('tax')) return 'Bills'
  if (s.includes('trans')) return 'Transport'
  if (s.includes('hous')) return 'Housing'
  return 'Other'
}

export function CategoryTrendChart({ transactions }: CategoryTrendChartProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(14)
  const [hoveredCat, setHoveredCat] = useState<string | null>(null)

  const { chartData, categories, stats } = useMemo(() => {
    const expenses = transactions.filter((t) => t.type === 'expense')

    if (expenses.length === 0) {
      const sliced = SAMPLE_DAYS.slice(-Math.min(rangeDays, SAMPLE_DAYS.length))
      const cats = ['Food', 'Groceries', 'Shopping', 'Bills', 'Transport']
      let total = 0
      let peakDay = sliced[0]?.label || '-'
      let peakAmt = 0
      const catSums: Record<string, number> = {}

      sliced.forEach((row: any) => {
        let daySum = 0
        cats.forEach((c) => {
          const val = Number(row[c] || 0)
          daySum += val
          catSums[c] = (catSums[c] || 0) + val
        })
        total += daySum
        if (daySum > peakAmt) {
          peakAmt = daySum
          peakDay = row.label
        }
      })

      const topCat = Object.entries(catSums).sort((a, b) => b[1] - a[1])[0]?.[0] || 'Food'
      return {
        chartData: sliced,
        categories: cats,
        stats: {
          total,
          avgPerDay: Math.round(total / Math.max(sliced.length, 1)),
          peakDay,
          peakAmt,
          topCat,
          topCatAmt: catSums[topCat] || 0,
        },
      }
    }

    // Build real daily stacked bars from user's transactions
    const byDate: Record<string, Record<string, any>> = {}
    const catSet = new Set<string>()
    const catSums: Record<string, number> = {}

    expenses.forEach((t) => {
      const d = new Date(t.date)
      const key = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
      const cat = normalizeCat(t.category)
      catSet.add(cat)
      if (!byDate[key]) byDate[key] = { label: key, _ts: d.getTime() }
      const amt = Number(t.amount || 0)
      byDate[key][cat] = (byDate[key][cat] || 0) + amt
      catSums[cat] = (catSums[cat] || 0) + amt
    })

    const sorted = Object.values(byDate)
      .sort((a, b) => a._ts - b._ts)
      .slice(-rangeDays)
    const cats = Array.from(catSet)

    let total = 0
    let peakDay = sorted[0]?.label || '-'
    let peakAmt = 0
    sorted.forEach((row) => {
      const daySum = cats.reduce((s, c) => s + Number(row[c] || 0), 0)
      total += daySum
      if (daySum > peakAmt) {
        peakAmt = daySum
        peakDay = row.label
      }
    })
    const topCat = Object.entries(catSums).sort((a, b) => b[1] - a[1])[0]?.[0] || cats[0] || 'Other'

    return {
      chartData: sorted,
      categories: cats,
      stats: {
        total,
        avgPerDay: Math.round(total / Math.max(sorted.length, 1)),
        peakDay,
        peakAmt,
        topCat,
        topCatAmt: catSums[topCat] || 0,
      },
    }
  }, [transactions, rangeDays])

  return (
    <div className="card p-5 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              Expenditure Analysis
            </span>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Stacked Subcategories
            </span>
          </div>
          <h3 className="text-base font-semibold text-white mt-0.5">
            Expenses by Category &amp; Trend
          </h3>
        </div>

        {/* Range Switcher */}
        <div className="inline-flex rounded-lg bg-[#0D1016] border border-white/[0.08] p-0.5 text-xs">
          {([7, 14, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRangeDays(days)}
              className={`px-3 py-1.5 rounded-md transition-colors ${
                rangeDays === days
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-medium'
                  : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
              }`}
            >
              Last {days} Days
            </button>
          ))}
        </div>
      </div>

      {/* 4 Mini KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Total Selected Spend
          </p>
          <p className="text-lg font-mono font-semibold text-white mt-1 tabular-nums">
            ₹{stats.total.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Average / Day
          </p>
          <p className="text-lg font-mono font-semibold text-emerald-400 mt-1 tabular-nums">
            ₹{stats.avgPerDay.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Peak Spending Day
          </p>
          <p className="text-lg font-mono font-semibold text-rose-400 mt-1 tabular-nums">
            ₹{stats.peakAmt.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-500">{stats.peakDay}</p>
        </div>
        <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
          <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Top Subcategory
          </p>
          <p className="text-base font-semibold text-white mt-1 flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: CAT_COLORS[stats.topCat] || '#10b981' }}
            />
            <span className="truncate">{stats.topCat}</span>
          </p>
          <p className="text-[11px] font-mono text-zinc-500">
            ₹{stats.topCatAmt.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <div className="h-64 w-full rounded-xl bg-[#0D1016] border border-white/[0.06] p-4">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#71717a', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: '#71717a', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}K` : `₹${v}`)}
            />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              formatter={(val: any, name: any) => [`₹${Number(val).toLocaleString('en-IN')}`, name]}
              contentStyle={{
                backgroundColor: '#11141B',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#f4f4f5',
              }}
            />
            {categories.map((cat, idx) => (
              <Bar
                key={cat}
                dataKey={cat}
                stackId="a"
                fill={CAT_COLORS[cat] || '#10b981'}
                fillOpacity={!hoveredCat || hoveredCat === cat ? 0.9 : 0.2}
                radius={idx === categories.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Pill Legend Footer */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <span className="text-[11px] text-zinc-500 mr-1">Hover to highlight:</span>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onMouseEnter={() => setHoveredCat(cat)}
            onMouseLeave={() => setHoveredCat(null)}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border transition-colors ${
              hoveredCat === cat
                ? 'bg-white/[0.08] border-white/[0.2] text-white'
                : 'bg-[#0D1016] border-white/[0.08] text-zinc-300 hover:border-white/[0.15]'
            }`}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: CAT_COLORS[cat] || '#10b981' }}
            />
            <span>{cat}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
