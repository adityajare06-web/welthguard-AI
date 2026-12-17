import { Outlet, Navigate } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { BrandLogo } from '@components/common/BrandLogo'
import { Lock, ShieldCheck, ArrowUpRight } from 'lucide-react'

export function AuthLayout() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen bg-[#0A0C10] text-zinc-100 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Editorial & Institutional Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#0D1016] border-r border-white/[0.06] p-10 xl:p-12 relative overflow-hidden">
        {/* Subtle architectural grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Top Brand */}
        <div className="relative z-10">
          <BrandLogo size="md" badge="Private" />
        </div>

        {/* Center Editorial Copy & Snapshot */}
        <div className="relative z-10 space-y-8 my-auto py-8">
          <div className="space-y-4">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-emerald-400">
              Institutional Wealth OS
            </p>
            <h1 className="font-serif text-4xl xl:text-[42px] leading-[1.12] tracking-tight text-white">
              Private wealth intelligence, engineered for clarity.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
              Consolidate portfolios, track real-time net worth across equities, fixed income, and cashflow, and consult your private AI analyst inside an encrypted vault.
            </p>
          </div>

          {/* Minimalist Portfolio Snapshot Card */}
          <div className="rounded-xl bg-[#11141B] border border-white/[0.08] p-5 space-y-4 max-w-md">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">Consolidated Net Worth</span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                <ArrowUpRight className="w-3 h-3" />
                +14.8% YTD
              </span>
            </div>
            <div className="text-2xl font-mono font-semibold tracking-tight text-white tabular-nums">
              ₹48,92,400.00
            </div>
            <div className="space-y-2">
              <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden flex">
                <div className="h-full bg-emerald-500 w-[52%]" />
                <div className="h-full bg-zinc-300 w-[28%]" />
                <div className="h-full bg-zinc-600 w-[20%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                <span>Equities 52%</span>
                <span>Fixed Income 28%</span>
                <span>Liquid 20%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Security Posture */}
        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500 pt-6 border-t border-white/[0.06]">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span>AES-256-GCM Vault</span>
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <Lock className="w-3.5 h-3.5" />
            <span>Zero-Knowledge</span>
          </div>
        </div>
      </aside>

      {/* Right Form Container */}
      <main className="lg:col-span-7 flex flex-col justify-center items-center px-6 py-12 sm:px-10">
        {/* Mobile Brand Header */}
        <div className="lg:hidden mb-8">
          <BrandLogo size="sm" badge="Private" />
        </div>

        <div className="w-full max-w-[400px]">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export default AuthLayout
