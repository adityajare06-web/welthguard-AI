import { Outlet, Navigate, Link, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '@context/AuthContext'
import { BrandLogo } from '@components/common/BrandLogo'
import { EarthSceneCanvas } from '@components/common/EarthSceneCanvas'
import { Lock, ShieldCheck, LineChart, FileSpreadsheet, Bot } from 'lucide-react'

const heroContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.14,
      delayChildren: 0.15,
    },
  },
}

const heroItemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55 },
  },
}

export function AuthLayout() {
  const { isAuthenticated } = useAuth()
  const { pathname } = useLocation()
  const isRegister = pathname === '/register'

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  const highlights = [
    {
      icon: LineChart,
      title: 'Angel One & Broker Sync',
      desc: 'Live NSE Demat holdings, mutual funds & SIP tracking',
      featured: true,
    },
    {
      icon: FileSpreadsheet,
      title: 'Bank PDF & UPI Auto-Import',
      desc: 'Parse Slice, HDFC, SBI & ICICI credits and expenses',
      featured: false,
    },
    {
      icon: Bot,
      title: 'AI Wealth Copilot',
      desc: 'Cashflow Sankey telemetry & screenshot portfolio OCR',
      featured: false,
    },
  ]

  return (
    <main
      id="main-content"
      className="relative flex min-h-screen w-full bg-[#04060f] text-[#f3f6ff] selection:bg-[#5df0a8]/30 overflow-x-hidden lg:h-screen lg:overflow-hidden"
      style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif" }}
    >
      {/* Fixed Full-Viewport 3D WebGL Earth (matches Landing Page) */}
      <EarthSceneCanvas variant="auth" />

      {/* Top Scrim for Mobile & Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
        style={{
          background:
            'radial-gradient(120% 75% at 75% 50%, rgba(4,6,15,0.72) 0%, rgba(4,6,15,0.35) 55%, rgba(4,6,15,0.2) 100%)',
        }}
      />

      {/* Left Column — Floating Editorial Copy over Live 3D Earth */}
      <section className="hidden lg:flex w-[50%] relative z-10 flex-col justify-between p-10 xl:p-14 h-full">
        <div>
          <Link to="/" aria-label="Back to WealthGuard Home" className="inline-flex items-center">
            <BrandLogo size="md" badge="Private" />
          </Link>
        </div>

        <motion.div
          key={pathname}
          variants={heroContainerVariants}
          initial="hidden"
          animate="visible"
          className="w-full max-w-md space-y-7 my-auto"
        >
          <motion.div variants={heroItemVariants}>
            <span className="inline-block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#5df0a8]">
              00 // PRIVATE WEALTH OS
            </span>
          </motion.div>

          <motion.div variants={heroItemVariants} className="space-y-3">
            <h1 className="text-4xl xl:text-[50px] font-extrabold leading-[1.05] tracking-[-0.03em] text-[#f3f6ff] drop-shadow-[0_4px_30px_rgba(0,0,0,0.65)]">
              {isRegister ? (
                <>
                  Put your wealth{' '}
                  <em className="not-italic bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] bg-clip-text text-transparent">
                    in orbit
                  </em>
                </>
              ) : (
                <>
                  Own wealth, not{' '}
                  <em className="not-italic bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] bg-clip-text text-transparent">
                    spreadsheets
                  </em>
                </>
              )}
            </h1>
            <p className="text-[#9aa6c4] text-sm xl:text-base leading-relaxed max-w-sm">
              {isRegister
                ? 'Activate your encrypted vault to unify Indian Demat brokers, bank PDFs, and AI wealth insights.'
                : 'Sign in to access live cash flow telemetry, Angel One SmartAPI sync, and your AI copilot.'}
            </p>
          </motion.div>

          <motion.div variants={heroItemVariants} className="space-y-2.5">
            {highlights.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.title}
                  className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl backdrop-blur-md transition-colors ${
                    item.featured
                      ? 'bg-[rgba(93,240,168,0.12)] border border-[rgba(93,240,168,0.35)] text-[#f3f6ff]'
                      : 'bg-[rgba(12,18,38,0.55)] border border-[rgba(150,175,230,0.12)] text-[#9aa6c4]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      item.featured
                        ? 'bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018]'
                        : 'bg-white/[0.06] border border-white/[0.08] text-[#5df0a8]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#f3f6ff] leading-tight">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#9aa6c4] truncate mt-0.5">{item.desc}</p>
                  </div>
                </div>
              )
            })}
          </motion.div>
        </motion.div>

        <div className="flex items-center justify-between text-xs text-[#6b7796] pt-4 border-t border-[rgba(150,175,230,0.12)] max-w-md">
          <span className="inline-flex items-center gap-1.5 text-[#9aa6c4]">
            <ShieldCheck className="w-4 h-4 text-[#5df0a8]" />
            AES-256-GCM Encrypted
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
            <Lock className="w-3.5 h-3.5 text-[#5df0a8]" />
            Zero-Knowledge Vault
          </span>
        </div>
      </section>

      {/* Right Column — Glassmorphic Auth Card */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-start sm:justify-center py-5 sm:py-10 px-4 sm:px-10 lg:px-12 xl:px-16 overflow-y-auto">
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: 'easeOut' }}
          className="w-full max-w-[480px] space-y-5 pb-6 lg:pb-0"
        >
          {/* Mobile Header */}
          <div className="lg:hidden flex items-center justify-between px-1">
            <Link to="/" aria-label="Back to WealthGuard Home" className="inline-flex items-center">
              <BrandLogo size="sm" badge="Private" />
            </Link>
            <span className="text-[11px] font-semibold tracking-wider uppercase px-3 py-1 rounded-full bg-[rgba(93,240,168,0.1)] border border-[rgba(93,240,168,0.22)] text-[#5df0a8]">
              {isRegister ? 'New Vault' : 'Vault Access'}
            </span>
          </div>

          <div
            className="relative overflow-hidden rounded-[26px] p-6 sm:p-8 border border-[rgba(150,175,230,0.22)] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.75)] backdrop-blur-[18px]"
            style={{
              background:
                'radial-gradient(120% 140% at 50% 0%, rgba(93,240,168,0.09), transparent 55%), rgba(16,24,48,0.65)',
            }}
          >
            <Outlet />
          </div>
        </motion.div>
      </section>
    </main>
  )
}
