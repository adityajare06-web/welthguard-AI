import { useMemo, useState } from 'react'
import { ZoomIn, ZoomOut, RotateCcw, Download } from 'lucide-react'

export interface SankeyNode {
  id: string
  label: string
  column: 0 | 1 | 2 | 3
  color: string
  value: number
}

export interface SankeyLink {
  source: string
  target: string
  value: number
}

interface CashFlowSankeyProps {
  totalIncome: number
  totalExpense: number
  portfolioValue: number
  categoryTotals: Record<string, number>
}

const COLUMN_TITLES = [
  '1. INFLOW',
  '2. ACCOUNTS',
  '3. CHANNELS',
  '4. DESTINATIONS',
]

const CATEGORY_COLORS: Record<string, string> = {
  food: '#f97316',
  housing: '#f59e0b',
  shopping: '#ec4899',
  utilities: '#8b5cf6',
  transportation: '#3b82f6',
  healthcare: '#ef4444',
  entertainment: '#06b6d4',
  subscriptions: '#14b8a6',
  investments: '#6366f1',
  other_expense: '#10b981',
}

export function CashFlowSankey({
  totalIncome,
  totalExpense,
  portfolioValue,
  categoryTotals,
}: CashFlowSankeyProps) {
  const [zoom, setZoom] = useState(1)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const { nodes, links } = useMemo(() => {
    const hasRealData = totalIncome > 0 || totalExpense > 0 || portfolioValue > 0

    if (!hasRealData) {
      // Sample institutional cashflow structure when ledger is empty
      const sampleNodes: SankeyNode[] = [
        { id: 'salary', label: 'Salary & Bonus', column: 0, color: '#10b981', value: 185000 },
        { id: 'dividends', label: 'Dividends & Yield', column: 0, color: '#14b8a6', value: 24000 },
        { id: 'primary', label: 'Primary Savings', column: 1, color: '#3b82f6', value: 145000 },
        { id: 'brokerage', label: 'Wealth Account', column: 1, color: '#6366f1', value: 64000 },
        { id: 'upi', label: 'UPI & Direct', column: 2, color: '#f97316', value: 78000 },
        { id: 'cards', label: 'Credit & Bills', column: 2, color: '#8b5cf6', value: 42000 },
        { id: 'sip', label: 'SIP & Equities', column: 2, color: '#10b981', value: 89000 },
        { id: 'housing', label: 'Housing & Rent', column: 3, color: '#f59e0b', value: 45000 },
        { id: 'living', label: 'Food & Living', column: 3, color: '#ec4899', value: 48000 },
        { id: 'bills', label: 'Utilities & Tax', column: 3, color: '#8b5cf6', value: 27000 },
        { id: 'portfolio', label: 'Long-Term Corpus', column: 3, color: '#10b981', value: 89000 },
      ]
      const sampleLinks: SankeyLink[] = [
        { source: 'salary', target: 'primary', value: 145000 },
        { source: 'salary', target: 'brokerage', value: 40000 },
        { source: 'dividends', target: 'brokerage', value: 24000 },
        { source: 'primary', target: 'upi', value: 78000 },
        { source: 'primary', target: 'cards', value: 42000 },
        { source: 'primary', target: 'sip', value: 25000 },
        { source: 'brokerage', target: 'sip', value: 64000 },
        { source: 'upi', target: 'housing', value: 45000 },
        { source: 'upi', target: 'living', value: 33000 },
        { source: 'cards', target: 'living', value: 15000 },
        { source: 'cards', target: 'bills', value: 27000 },
        { source: 'sip', target: 'portfolio', value: 89000 },
      ]
      return { nodes: sampleNodes, links: sampleLinks }
    }

    const incomeVal = Math.max(totalIncome, totalExpense + portfolioValue, 1000)
    const expVal = Math.max(totalExpense, 1)
    const invVal = Math.max(portfolioValue, 0)

    const topCats = Object.entries(categoryTotals)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)

    const catNodes: SankeyNode[] =
      topCats.length > 0
        ? topCats.map(([k, v]) => ({
            id: `cat_${k}`,
            label: k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            column: 3 as const,
            color: CATEGORY_COLORS[k] || '#ec4899',
            value: v,
          }))
        : [{ id: 'cat_other', label: 'Living Expenses', column: 3, color: '#ec4899', value: expVal }]

    if (invVal > 0) {
      catNodes.push({
        id: 'cat_portfolio',
        label: 'Portfolio Corpus',
        column: 3,
        color: '#10b981',
        value: invVal,
      })
    }

    const builtNodes: SankeyNode[] = [
      { id: 'inflow', label: 'Total Inflows', column: 0, color: '#10b981', value: incomeVal },
      { id: 'primary', label: 'Primary Account', column: 1, color: '#3b82f6', value: incomeVal },
      { id: 'direct', label: 'Expenses & UPI', column: 2, color: '#f97316', value: expVal },
      ...(invVal > 0
        ? [{ id: 'invest', label: 'Investments', column: 2 as const, color: '#6366f1', value: invVal }]
        : []),
      ...catNodes,
    ]

    const builtLinks: SankeyLink[] = [
      { source: 'inflow', target: 'primary', value: incomeVal },
      { source: 'primary', target: 'direct', value: expVal },
      ...(invVal > 0 ? [{ source: 'primary', target: 'invest', value: invVal }] : []),
      ...catNodes
        .filter((n) => n.id !== 'cat_portfolio')
        .map((n) => ({ source: 'direct', target: n.id, value: n.value })),
      ...(invVal > 0 ? [{ source: 'invest', target: 'cat_portfolio', value: invVal }] : []),
    ]

    return { nodes: builtNodes, links: builtLinks }
  }, [totalIncome, totalExpense, portfolioValue, categoryTotals])

  // Compute SVG layout
  const W = 1040
  const H = 380
  const PAD_X = 24
  const PAD_TOP = 42
  const PAD_BOT = 18
  const NODE_W = 14
  const COL_X = [PAD_X, 320, 620, W - PAD_X - 160]

  const layout = useMemo(() => {
    const colTotals = [0, 1, 2, 3].map((col) =>
      nodes.filter((n) => n.column === col).reduce((s, n) => s + n.value, 0)
    )
    const maxColTotal = Math.max(...colTotals, 1)
    const availH = H - PAD_TOP - PAD_BOT

    const nodeRects: Record<
      string,
      SankeyNode & { x: number; y: number; h: number }
    > = {}

    ;[0, 1, 2, 3].forEach((col) => {
      const colNodes = nodes.filter((n) => n.column === col)
      const gap = 14
      const totalGaps = Math.max(0, colNodes.length - 1) * gap
      const scale = (availH - totalGaps) / maxColTotal
      let curY = PAD_TOP
      colNodes.forEach((n) => {
        const h = Math.max(16, n.value * scale)
        nodeRects[n.id] = { ...n, x: COL_X[col], y: curY, h }
        curY += h + gap
      })
    })

    const outOffsets: Record<string, number> = {}
    const inOffsets: Record<string, number> = {}
    Object.keys(nodeRects).forEach((id) => {
      outOffsets[id] = nodeRects[id].y
      inOffsets[id] = nodeRects[id].y
    })

    const linkPaths = links.map((l, idx) => {
      const s = nodeRects[l.source]
      const t = nodeRects[l.target]
      if (!s || !t) return null

      const sTotal = links
        .filter((x) => x.source === l.source)
        .reduce((sum, x) => sum + x.value, 0) || 1
      const tTotal = links
        .filter((x) => x.target === l.target)
        .reduce((sum, x) => sum + x.value, 0) || 1

      const sh = Math.max(4, (l.value / sTotal) * s.h)
      const th = Math.max(4, (l.value / tTotal) * t.h)

      const y0 = outOffsets[l.source]
      const y1 = inOffsets[l.target]
      outOffsets[l.source] += sh
      inOffsets[l.target] += th

      const x0 = s.x + NODE_W
      const x1 = t.x
      const mx = (x0 + x1) / 2

      const d = [
        `M ${x0} ${y0}`,
        `C ${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`,
        `L ${x1} ${y1 + th}`,
        `C ${mx} ${y1 + th}, ${mx} ${y0 + sh}, ${x0} ${y0 + sh}`,
        'Z',
      ].join(' ')

      const cy0 = y0 + sh / 2
      const cy1 = y1 + th / 2
      const centerD = `M ${x0} ${cy0} C ${mx} ${cy0}, ${mx} ${cy1}, ${x1} ${cy1}`

      return {
        id: `link_${idx}`,
        source: l.source,
        target: l.target,
        value: l.value,
        d,
        centerD,
        thickness: Math.min(sh, th),
        dur: `${(2.4 + (idx % 4) * 0.45).toFixed(2)}s`,
        sColor: s.color,
        tColor: t.color,
      }
    }).filter(Boolean) as Array<{
      id: string
      source: string
      target: string
      value: number
      d: string
      centerD: string
      thickness: number
      dur: string
      sColor: string
      tColor: string
    }>

    return { nodeRects: Object.values(nodeRects), linkPaths }
  }, [nodes, links])

  const handleDownloadSvg = () => {
    const svgEl = document.getElementById('wg-sankey-svg')
    if (!svgEl) return
    const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'wealthguard-cashflow-sankey.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="relative rounded-xl bg-[#0D1016] border border-white/[0.06] overflow-hidden">
      {/* Floating Right Controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1 bg-[#11141B]/90 border border-white/[0.08] rounded-lg p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.4, +(z + 0.1).toFixed(1)))}
          className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          title="Zoom in"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.7, +(z - 0.1).toFixed(1)))}
          className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          title="Zoom out"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom(1)}
          className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          title="Reset view"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={handleDownloadSvg}
          className="p-1.5 rounded text-zinc-400 hover:text-white hover:bg-white/[0.06]"
          title="Download SVG"
        >
          <Download className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="overflow-x-auto p-3">
        <svg
          id="wg-sankey-svg"
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto min-w-[740px] transition-transform duration-200"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
        >
          <defs>
            {layout.linkPaths.map((l) => (
              <linearGradient key={l.id} id={`grad-${l.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={l.sColor} stopOpacity="0.45" />
                <stop offset="100%" stopColor={l.tColor} stopOpacity="0.45" />
              </linearGradient>
            ))}
          </defs>

          {/* Column Headers */}
          {COLUMN_TITLES.map((title, idx) => (
            <text
              key={title}
              x={COL_X[idx]}
              y={22}
              fill="#71717a"
              fontSize="10"
              fontWeight="700"
              letterSpacing="0.08em"
              fontFamily="JetBrains Mono, monospace"
            >
              {title}
            </text>
          ))}

          {/* Flow Ribbons + Flowing Streamlines & Particles */}
          {layout.linkPaths.map((l, idx) => {
            const isHighlighted =
              !hoveredId || hoveredId === l.source || hoveredId === l.target || hoveredId === l.id
            return (
              <g key={l.id}>
                <path
                  d={l.d}
                  fill={`url(#grad-${l.id})`}
                  opacity={isHighlighted ? 0.85 : 0.15}
                  className="transition-opacity duration-200 cursor-pointer"
                  onMouseEnter={() => setHoveredId(l.id)}
                  onMouseLeave={() => setHoveredId(null)}
                >
                  <title>{`₹${l.value.toLocaleString('en-IN')}`}</title>
                </path>

                {/* Animated Flowing Streamline */}
                <path
                  d={l.centerD}
                  fill="none"
                  stroke={l.tColor}
                  strokeOpacity={isHighlighted ? 0.45 : 0.08}
                  strokeWidth={Math.max(1.5, Math.min(3.5, l.thickness * 0.12))}
                  strokeDasharray="10 18"
                  strokeLinecap="round"
                  className="sankey-flow-stream pointer-events-none"
                />

                {/* Glowing Capital Flow Particle */}
                {isHighlighted && (
                  <circle
                    r={hoveredId ? 3.2 : 2.4}
                    fill="#ffffff"
                    fillOpacity="0.85"
                    className="pointer-events-none"
                  >
                    <animateMotion
                      path={l.centerD}
                      dur={l.dur}
                      begin={`${(idx * 0.35) % 2}s`}
                      repeatCount="indefinite"
                    />
                  </circle>
                )}
              </g>
            )
          })}

          {/* Nodes & Labels */}
          {layout.nodeRects.map((n) => {
            const isDimmed = hoveredId && hoveredId !== n.id && !layout.linkPaths.some(
              (l) => l.id === hoveredId && (l.source === n.id || l.target === n.id)
            )
            return (
              <g
                key={n.id}
                opacity={isDimmed ? 0.3 : 1}
                className="transition-opacity duration-200 cursor-pointer"
                onMouseEnter={() => setHoveredId(n.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <rect
                  x={n.x}
                  y={n.y}
                  width={NODE_W}
                  height={n.h}
                  rx={4}
                  fill={n.color}
                />
                <text
                  x={n.x + NODE_W + 10}
                  y={n.y + n.h / 2 - 4}
                  fill="#f4f4f5"
                  fontSize="11.5"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {n.label}
                </text>
                <text
                  x={n.x + NODE_W + 10}
                  y={n.y + n.h / 2 + 11}
                  fill="#a1a1aa"
                  fontSize="10.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ₹{n.value.toLocaleString('en-IN')}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
