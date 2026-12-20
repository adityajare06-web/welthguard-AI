import { Outlet, Navigate, Link } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { BrandLogo } from '@components/common/BrandLogo'
import { SpatialVaultScene } from '@components/common/SpatialVaultScene'
import { AmbientBackground } from '@components/common/AmbientBackground'
import { LegalFooter } from '@components/common/LegalFooter'
import { Lock, ShieldCheck } from 'lucide-react'

export function AuthLayout() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="relative min-h-screen text-zinc-100 grid grid-cols-1 lg:grid-cols-12">
      <AmbientBackground variant="landing" />
      {/* Left Monochrome Architectural Panel */}
      <aside className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-[#09090C]/80 backdrop-blur-xl border-r border-white/[0.08] p-10 xl:p-12 relative overflow-hidden">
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
          <Link to="/" aria-label="Back to WealthGuard Home">
            <BrandLogo size="md" badge="Private" />
          </Link>
        </div>

        {/* Center Editorial Copy & Snapshot */}
        <div className="relative z-10 space-y-8 my-auto py-8">
          <div className="space-y-4">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-zinc-400">
              00 / Private Wealth Platform
            </p>
            <h1 className="text-4xl xl:text-[42px] font-semibold leading-[1.08] tracking-tight text-white">
              Meet WealthGuard — Modern finance for ambitious portfolios.
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed max-w-md">
              Consolidate accounts, track real-time net worth across equities, fixed income, and cashflow, and consult your private AI analyst inside an encrypted vault.
            </p>
          </div>

          {/* Interactive 3D Spatial Wealth Vault Scene */}
          <SpatialVaultScene />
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
      <main id="main-content" className="lg:col-span-7 flex flex-col justify-between px-6 py-8 sm:px-10">
        <div className="my-auto flex flex-col items-center w-full">
          {/* Mobile Brand Header */}
          <div className="lg:hidden mb-8">
            <Link to="/" aria-label="Back to WealthGuard Home">
              <BrandLogo size="sm" badge="Private" />
            </Link>
          </div>

          <div className="w-full max-w-[420px] card p-6 sm:p-8">
            <Outlet />
          </div>
        </div>
        <div className="mt-8">
          <LegalFooter />
        </div>
      </main>
    </div>
  )
}

export default AuthLayout
