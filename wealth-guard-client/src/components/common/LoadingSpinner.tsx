import { useEffect, useState } from 'react'
import { clsx } from 'clsx'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  fullScreen?: boolean
  overlay?: boolean
}

function CashCountingLoader({ compact = false }: { compact?: boolean }) {
  const [amount, setAmount] = useState(12480)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const id = window.setInterval(() => {
      setAmount((prev) => (prev >= 98450 ? 12480 : prev + 1375))
      setTick((t) => (t + 1) % 3)
    }, 90)
    return () => window.clearInterval(id)
  }, [])

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2" role="status" aria-label="Loading">
        <span className="w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono font-bold text-xs flex items-center justify-center animate-pulse">
          $
        </span>
        <span className="font-mono text-xs text-zinc-300 tabular-nums">
          ${amount.toLocaleString('en-US')}
        </span>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col items-center gap-4 px-8 py-6 rounded-2xl bg-[#11141B] border border-white/[0.08] shadow-2xl"
      role="status"
      aria-label="Loading"
    >
      {/* Stacked Bills + Dollar Sign Animation */}
      <div className="relative flex items-center justify-center w-16 h-16">
        <div
          className={clsx(
            'absolute inset-0 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 transition-transform duration-200',
            tick === 0 ? 'scale-100 rotate-0' : tick === 1 ? 'scale-105 -rotate-3' : 'scale-100 rotate-3'
          )}
        />
        <div className="relative w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 font-mono text-2xl font-bold shadow-inner">
          <span className="animate-bounce">$</span>
        </div>
      </div>

      {/* Live Ticking Cash Counter */}
      <div className="text-center space-y-1">
        <div className="font-mono text-xl font-semibold text-white tabular-nums tracking-tight">
          ${amount.toLocaleString('en-US')}.00
        </div>
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-500">
          Counting Assets...
        </p>
      </div>

      {/* Animated Progress Bar */}
      <div className="w-40 h-1 rounded-full bg-white/[0.06] overflow-hidden">
        <div
          className="h-full bg-emerald-400 rounded-full transition-all duration-150"
          style={{ width: `${((amount - 12480) / (98450 - 12480)) * 100}%` }}
        />
      </div>
    </div>
  )
}

export function LoadingSpinner({
  size = 'md',
  className = '',
  fullScreen = false,
  overlay = false,
}: LoadingSpinnerProps) {
  if (fullScreen) {
    return <PageSkeleton />
  }

  if (overlay) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-[#0A0C10]/85 backdrop-blur-sm rounded-xl z-20">
        <CashCountingLoader compact />
      </div>
    )
  }

  const sizeMap = {
    sm: 'w-5 h-5 text-[11px]',
    md: 'w-8 h-8 text-sm',
    lg: 'w-11 h-11 text-lg',
  }

  return (
    <div className={clsx('flex items-center justify-center', className)} role="status" aria-label="Loading">
      <div
        className={clsx(
          'rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono font-bold flex items-center justify-center animate-pulse',
          sizeMap[size]
        )}
      >
        $
      </div>
      <span className="sr-only">Loading...</span>
    </div>
  )
}

export function PageLoader() {
  return <PageSkeleton />
}

export function PageSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-pulse">
      <div className="space-y-2">
        <div className="h-7 w-48 bg-white/[0.08] rounded-lg" />
        <div className="h-4 w-72 bg-white/[0.05] rounded" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card p-5 space-y-3">
            <div className="h-3.5 w-24 bg-white/[0.06] rounded" />
            <div className="h-7 w-36 bg-white/[0.08] rounded" />
          </div>
        ))}
      </div>
      <div className="card p-6 space-y-4">
        <div className="h-5 w-40 bg-white/[0.07] rounded" />
        <div className="space-y-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 w-full bg-white/[0.04] rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  )
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-6 animate-pulse">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-white/[0.06] rounded-lg" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-3/4 bg-white/[0.06] rounded" />
              <div className="h-3 w-1/2 bg-white/[0.06] rounded" />
            </div>
            <div className="h-8 w-24 bg-white/[0.06] rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="table-container animate-pulse">
      <table className="table">
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i}><div className="h-4 w-full bg-white/[0.06] rounded" /></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row}>
              {Array.from({ length: cols }).map((_, col) => (
                <td key={col}><div className="h-4 w-full bg-white/[0.06] rounded" /></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function ChartSkeleton({ height = 300 }: { height?: number }) {
  return (
    <div className="card p-6 animate-pulse" style={{ height }}>
      <div className="h-6 w-1/4 bg-white/[0.06] rounded mb-6" />
      <div className="h-full bg-white/[0.04] rounded" />
    </div>
  )
}
