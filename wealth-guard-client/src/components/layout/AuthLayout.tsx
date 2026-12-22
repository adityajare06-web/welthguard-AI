import { Outlet, Navigate, Link } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { BrandLogo } from '@components/common/BrandLogo'
import { SpatialVaultScene } from '@components/common/SpatialVaultScene'
import { LegalFooter } from '@components/common/LegalFooter'
import { Lock, ShieldCheck } from 'lucide-react'

export function AuthLayout() {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="relative min-h-screen bg-[#0f1011] text-white grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
      {/* Custom Generated Midnight Gallery Monoliths Backdrop */}
      <img
        src="/images/wealth-vault-art.jpg"
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
      />
      {/* Left Nocturnal Gallery Panel */}
      <aside
        className="hidden lg:flex lg:col-span-5 flex-col justify-between border-r border-white/[0.08] p-10 xl:p-12 relative overflow-hidden"
        style={{
          background:
            'linear-gradient(180deg, #0f1011 0%, rgb(19,29,39) 28%, rgba(26,71,136,0.34) 65%, #090a0b 100%)',
        }}
      >
        <img
          src="/images/hero-gallery-bg.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none select-none"
        />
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
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9f9fa0]">
              00 // PRIVATE WEALTH OS
            </p>
            <h1 className="font-display-serif font-light text-4xl xl:text-[52px] leading-[0.95] tracking-tight text-white">
              <em className="italic">Own</em> your wealth with quiet precision.
            </h1>
            <p className="text-sm font-light text-[#9f9fa0] leading-relaxed max-w-md">
              Consolidate Salary &amp; Savings accounts, Indian Demat brokers, and Crypto wallets inside one encrypted gallery.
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
      <main id="main-content" className="relative z-10 lg:col-span-7 flex flex-col justify-between px-6 py-8 sm:px-10">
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
