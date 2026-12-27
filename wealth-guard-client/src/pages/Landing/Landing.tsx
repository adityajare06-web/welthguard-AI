import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@components/common/BrandLogo'
import { LegalFooter } from '@components/common/LegalFooter'
import { EcosystemLogo } from '@components/common/BrandEcosystemLogos'
import {
  ScrollProgressLine,
  ScrollFanArcStage,
  ScrollPerspectiveReveal,
  ScrollReveal,
} from '@components/common/ScrollChoreography'
import {
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  TrendingUp,
  Landmark,
  LineChart,
  Coins,
  Bot,
  ShieldCheck,
  PieChart,
  FileSpreadsheet,
  Menu,
  X,
} from 'lucide-react'

type PreviewTab = 'dashboard' | 'accounts' | 'portfolio' | 'ai'

const CHROMATIC_MODULES = [
  {
    title: 'Portfolio & Broker Sync',
    desc: 'Pull live Demat holdings from Angel One SmartAPI, Dhan, or Upstox — or import CSVs from Zerodha and Groww.',
    bg: '#847dff',
    image: '/images/lens-portfolio.webp',
    scrim: 'linear-gradient(135deg, rgba(16, 13, 40, 0.86) 0%, rgba(26, 22, 64, 0.56) 55%, rgba(132, 125, 255, 0.25) 100%)',
    text: 'text-white',
    sub: 'text-white/90',
    icon: LineChart,
  },
  {
    title: 'Cashflow Telemetry',
    desc: 'Track monthly inflows, category allocations, and savings velocity with crisp Cyan Signal trendlines.',
    bg: '#00b3dd',
    image: '/images/lens-cashflow.webp',
    scrim: 'linear-gradient(135deg, rgba(4, 24, 34, 0.86) 0%, rgba(6, 44, 62, 0.58) 55%, rgba(0, 179, 221, 0.24) 100%)',
    text: 'text-white',
    sub: 'text-white/90',
    icon: TrendingUp,
  },
  {
    title: 'Salary, UPI & PDFs',
    desc: 'Upload bank statement PDFs (Slice, HDFC, SBI, ICICI) or CSVs to auto-categorize salary and expenses.',
    bg: '#dd90d8',
    image: '/images/lens-pdf.webp',
    scrim: 'linear-gradient(135deg, rgba(250, 238, 249, 0.90) 0%, rgba(242, 214, 240, 0.72) 55%, rgba(221, 144, 216, 0.30) 100%)',
    text: 'text-black',
    sub: 'text-black/80',
    icon: FileSpreadsheet,
  },
  {
    title: 'AI Financial Analyst',
    desc: 'Ask natural questions about your holdings or upload a broker screenshot to extract stocks automatically.',
    bg: '#90b8f0',
    image: '/images/lens-ai.webp',
    scrim: 'linear-gradient(135deg, rgba(235, 243, 255, 0.90) 0%, rgba(210, 228, 252, 0.72) 55%, rgba(144, 184, 240, 0.30) 100%)',
    text: 'text-black',
    sub: 'text-black/80',
    icon: Bot,
  },
  {
    title: 'Crypto On-Chain Vault',
    desc: 'Connect Bitcoin, Ethereum, Polygon, and Solana public addresses for live on-chain balance and INR sync.',
    bg: '#4b49aa',
    image: '/images/lens-crypto.webp',
    scrim: 'linear-gradient(135deg, rgba(12, 12, 32, 0.88) 0%, rgba(24, 23, 68, 0.60) 55%, rgba(75, 73, 170, 0.28) 100%)',
    text: 'text-white',
    sub: 'text-white/85',
    icon: Coins,
  },
  {
    title: 'SIPs, Goals & Net Worth',
    desc: 'Unify real estate, mutual funds, FDs, and liabilities in one consolidated balance sheet.',
    bg: '#d1c9ff',
    image: '/images/lens-networth.webp',
    scrim: 'linear-gradient(135deg, rgba(245, 242, 255, 0.90) 0%, rgba(226, 219, 255, 0.72) 55%, rgba(209, 201, 255, 0.30) 100%)',
    text: 'text-black',
    sub: 'text-black/80',
    icon: PieChart,
  },
]

export function Landing() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('dashboard')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [heroVideoReady, setHeroVideoReady] = useState(false)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false)
  const starCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setPrefersReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const canvas = starCanvasRef.current
    if (!canvas) return
    const drawStars = () => {
      const parent = canvas.parentElement
      if (!parent) return
      const width = parent.clientWidth
      const height = parent.clientHeight
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(1, Math.floor(width * dpr))
      canvas.height = Math.max(1, Math.floor(height * dpr))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      // Deterministic procedural starfield (static; only the video animates the sky)
      const count = Math.min(260, Math.max(90, Math.floor((width * height) / 4800)))
      let seed = 1337
      const rand = () => {
        seed = (seed * 16807) % 2147483647
        return (seed - 1) / 2147483646
      }
      for (let i = 0; i < count; i++) {
        const x = rand() * width
        const y = rand() * height * 0.85
        const r = rand() > 0.86 ? 1.35 : 0.8
        const alpha = 0.2 + rand() * 0.65
        ctx.fillStyle = `rgba(247, 247, 248, ${alpha.toFixed(2)})`
        ctx.beginPath()
        ctx.arc(x, y, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    drawStars()
    window.addEventListener('resize', drawStars)
    return () => window.removeEventListener('resize', drawStars)
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0f1011] text-white selection:bg-[#847dff]/30 selection:text-white">
      <ScrollProgressLine />

      {/* Sticky Glassmorphic Origin-Style Navigation */}
      <header className="sticky top-0 z-40 backdrop-blur-[24px] bg-[#0f1011]/75 border-b border-white/[0.08]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="WealthGuard AI Home">
            <BrandLogo size="sm" badge="Private" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-2.5">
            {[
              { label: 'PRODUCTS', href: '#modules' },
              { label: 'PREVIEW', href: '#showcase-preview' },
              { label: 'ECOSYSTEM', href: '#ecosystem' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="px-3 py-2 rounded-[8px] bg-white/[0.08] border border-white/[0.15] hover:bg-white/[0.14] font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-colors duration-200"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/privacy"
              className="px-3 py-2 rounded-[8px] border border-white/60 hover:bg-white/[0.08] font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-white transition-colors duration-200"
            >
              PRIVACY
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-4">
            <Link
              to="/login"
              className="hidden sm:inline-block text-sm text-[#9f9fa0] hover:text-white transition-colors duration-200"
            >
              Log In
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 sm:gap-2 bg-white text-black hover:bg-[#f5f5f7] rounded-[8px] px-3 py-2 sm:px-[18px] sm:py-[10px] text-xs sm:text-sm font-medium sm:font-normal transition-colors duration-200 shrink-0"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden w-9 h-9 rounded-[8px] bg-white/[0.08] border border-white/[0.15] flex items-center justify-center text-white"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.08] bg-[#0f1011]/95 backdrop-blur-xl px-4 py-3 space-y-2">
            {[
              { label: 'PRODUCTS', href: '#modules' },
              { label: 'PREVIEW', href: '#showcase-preview' },
              { label: 'ECOSYSTEM', href: '#ecosystem' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg bg-white/[0.05] font-mono text-xs uppercase tracking-[0.08em] text-white"
              >
                {item.label}
              </a>
            ))}
            <div className="flex items-center gap-2 pt-1">
              <Link
                to="/privacy"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-lg border border-white/20 font-mono text-xs uppercase tracking-[0.08em] text-white"
              >
                PRIVACY
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex-1 text-center px-3 py-2 rounded-lg border border-white/20 text-xs font-medium text-white"
              >
                Log In
              </Link>
            </div>
          </div>
        )}
      </header>

      <main id="main-content">
        {/* Section 1: Royal Violet Starfield & Glowing Planet Rim Hero */}
        <section className="relative overflow-hidden border-b border-white/[0.08] bg-[#000000]">
          {/* Procedural Static Starfield Canvas */}
          <canvas
            ref={starCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none select-none"
          />

          {/* Violet Planet Rim Fallback / Mobile Glow */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[420px] sm:h-[540px] pointer-events-none select-none"
            style={{
              background:
                'radial-gradient(ellipse 95% 65% at 50% -8%, rgba(160, 32, 255, 0.42) 0%, rgba(147, 18, 255, 0.22) 38%, rgba(0, 0, 0, 0) 72%)',
            }}
          />

          {/* Desktop Screen-Blended Violet Planet Rim Video */}
          {!prefersReducedMotion && (
            <video
              autoPlay
              loop
              muted
              playsInline
              onCanPlay={() => setHeroVideoReady(true)}
              aria-hidden="true"
              className={`hidden md:block absolute inset-x-0 top-0 w-full h-[640px] object-cover object-top pointer-events-none select-none mix-blend-screen transition-opacity duration-[800ms] ${
                heroVideoReady ? 'opacity-100' : 'opacity-0'
              }`}
              src="https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/e859f229-8ebd-43fb-a5a0-58006ba75327.mp4"
            />
          )}

          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-10 sm:pt-24 sm:pb-12 text-center space-y-6">
            {/* Promo Eyebrow Badge */}
            <div className="inline-flex items-center px-4 sm:px-8 py-2 sm:py-2.5 rounded-full bg-white/[0.08] border border-[#9312ff]/40 font-mono text-[10px] sm:text-[11px] font-medium uppercase tracking-[0.12em] sm:tracking-[0.14em] text-[#f7f7f8] backdrop-blur-md">
              FREE FOREVER · ZERO HIDDEN FEES · PRIVATE WEALTH OS
            </div>

            {/* Oversized Serif Display Headline */}
            <h1 className="font-display-serif font-light text-[40px] sm:text-7xl lg:text-[92px] leading-[0.96] sm:leading-[0.94] tracking-tight text-[#f7f7f8] max-w-4xl mx-auto">
              <em
                className="italic font-normal bg-clip-text text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(135deg, #f7f7f8 0%, #d4a6ff 45%, #9312ff 100%)',
                }}
              >
                Own
              </em>{' '}
              your wealth with quiet precision.
            </h1>

            <p className="text-base sm:text-lg font-light text-[#8b8988] leading-[1.5] max-w-[560px] mx-auto">
              Consolidate Salary &amp; Savings accounts, Indian Demat brokers like Angel One, Dhan &amp; Upstox, and Crypto wallets in one nocturnal financial gallery.
            </p>

            {/* Royal Violet Primary CTA */}
            <div className="max-w-xl mx-auto pt-2">
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 text-white rounded-[8px] px-[18px] py-[12px] text-base font-normal transition-all duration-200 hover:shadow-[0_0_26px_rgba(147,18,255,0.55)]"
                  style={{
                    background: 'linear-gradient(135deg, #a020ff 0%, #7a1cf8 100%)',
                  }}
                >
                  <span>Start Free Workspace</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#showcase-preview"
                  className="inline-flex items-center gap-2 border border-white/25 bg-white/[0.04] text-[#f7f7f8] hover:bg-white/[0.1] rounded-[8px] px-[18px] py-[12px] text-base font-normal transition-colors duration-200"
                >
                  <span>Explore Product</span>
                </a>
              </div>
            </div>
          </div>

          {/* Interactive 7-Card Fanned 3D Arc */}
          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollFanArcStage onSelectTab={setActiveTab} />
          </div>
        </section>

        {/* Section 2: Royal Violet Overview & Product Mockup Module */}
        <section id="showcase-preview" className="relative overflow-hidden bg-[#000000] py-20 sm:py-28">
          {/* Screen-blended Dashboard Violet Glow Strip */}
          <img
            src="https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/e0e14572-12e1-4c08-b471-a21521844945.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none select-none absolute left-1/2 -translate-x-1/2 top-16 w-[1240px] max-w-none mix-blend-screen opacity-80"
          />

          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <ScrollReveal>
              <div className="text-center max-w-2xl mx-auto space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#a020ff]">
                  OVERVIEW · PRODUCT ARCHITECTURE
                </p>
                <h2 className="font-display-serif font-light text-4xl sm:text-5xl leading-[0.95] text-[#f7f7f8]">
                  Every account, <em className="italic text-[#d4a6ff]">unified</em> in real time.
                </h2>
              </div>
            </ScrollReveal>

            <ScrollPerspectiveReveal>
              <div className="relative rounded-[16px] p-[1px] bg-gradient-to-b from-[#9312ff]/60 via-[#9312ff]/20 to-white/[0.08] shadow-[0_24px_90px_rgba(147,18,255,0.18)]">
                {/* Thin Glowing Violet Light Line Along Top Edge */}
                <div
                  aria-hidden="true"
                  className="absolute inset-x-12 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#a020ff] to-transparent blur-[1px]"
                />
                <div
                  className="rounded-[15px] overflow-hidden backdrop-blur-xl"
                  style={{
                    background: 'linear-gradient(180deg, rgba(16, 12, 24, 0.94) 0%, rgba(8, 8, 12, 0.98) 100%)',
                  }}
                >
                  {/* Chrome Header & Tab Switcher */}
                  <div className="px-5 py-3.5 border-b border-white/[0.08] bg-black/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="w-2 h-2 rounded-full bg-[#9312ff] shadow-[0_0_10px_#9312ff]" />
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8b8988]">
                        WEALTHGUARD // LIVE WORKSPACE PREVIEW
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'dashboard', label: 'Dashboard' },
                        { id: 'accounts', label: 'Accounts & Angel One' },
                        { id: 'portfolio', label: 'Portfolio' },
                        { id: 'ai', label: 'AI Analyst' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id as PreviewTab)}
                          className={`px-3 py-1 rounded-[8px] font-mono text-[11px] uppercase tracking-[0.06em] transition-all ${
                            activeTab === tab.id
                              ? 'text-white font-medium shadow-[0_0_16px_rgba(147,18,255,0.45)]'
                              : 'text-[#8b8988] hover:text-white bg-white/[0.04]'
                          }`}
                          style={
                            activeTab === tab.id
                              ? { background: 'linear-gradient(135deg, #a020ff 0%, #7a1cf8 100%)' }
                              : undefined
                          }
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Preview Canvas */}
                  <div className="p-5 sm:p-8 bg-[#07070a]/90 space-y-6">
                    {activeTab === 'dashboard' && (
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {[
                            { label: 'NET INBOUND', val: '₹2,09,000', delta: '+12.5%', up: true, sub: 'Salary + Dividends', icon: ArrowUpRight },
                            { label: 'NET OUTBOUND', val: '₹64,250', delta: '-3.1%', up: false, sub: 'Categorized UPI & Bills', icon: ArrowDownRight },
                            { label: 'NET CASH FLOW', val: '+₹1,44,750', delta: '+18.4%', up: true, sub: '69.3% savings rate', icon: Wallet },
                            { label: 'PORTFOLIO CORPUS', val: '₹18,45,800', delta: '+14.8%', up: true, sub: 'Angel One + Mutual Funds', icon: TrendingUp },
                          ].map((k) => {
                            const Icon = k.icon
                            return (
                              <div key={k.label} className="p-4 rounded-[12px] bg-white/[0.03] border border-white/[0.08] space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#8b8988]">{k.label}</span>
                                  <Icon className="w-4 h-4 text-[#a020ff]" />
                                </div>
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="text-xl font-mono font-medium text-[#f7f7f8] tabular-nums">{k.val}</p>
                                  <span
                                    className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded"
                                    style={{
                                      color: k.up ? '#45b558' : '#f03b2a',
                                      backgroundColor: k.up ? 'rgba(69,181,88,0.12)' : 'rgba(240,59,42,0.12)',
                                    }}
                                  >
                                    {k.delta}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#8b8988]">{k.sub}</p>
                              </div>
                            )
                          })}
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                          {/* Violet Area Chart */}
                          <div className="lg:col-span-8 p-5 rounded-[12px] bg-white/[0.03] border border-white/[0.08] space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#8b8988]">
                                DAILY DYNAMICS · CASHFLOW &amp; NET WORTH
                              </span>
                              <span className="font-mono text-[11px] text-[#45b558]">+18.4% VS LAST MONTH</span>
                            </div>
                            <svg viewBox="0 0 800 150" className="w-full h-36 overflow-visible" aria-hidden="true">
                              <defs>
                                <linearGradient id="violetAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="0%" stopColor="#9312ff" stopOpacity="0.42" />
                                  <stop offset="100%" stopColor="#9312ff" stopOpacity="0" />
                                </linearGradient>
                              </defs>
                              {[35, 75, 115].map((y) => (
                                <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
                              ))}
                              <path
                                d="M 0 115 C 110 100, 190 72, 290 78 C 390 84, 470 42, 580 48 C 660 52, 730 24, 800 16 L 800 150 L 0 150 Z"
                                fill="url(#violetAreaGrad)"
                              />
                              <path
                                d="M 0 115 C 110 100, 190 72, 290 78 C 390 84, 470 42, 580 48 C 660 52, 730 24, 800 16"
                                fill="none"
                                stroke="#a020ff"
                                strokeWidth="2.5"
                              />
                              <path
                                d="M 0 132 C 110 128, 190 120, 290 124 C 390 128, 470 112, 580 116 C 660 120, 730 104, 800 96"
                                fill="none"
                                stroke="#8b8988"
                                strokeWidth="1.5"
                                strokeDasharray="4 4"
                              />
                            </svg>
                          </div>

                          {/* Monthly Summary Card */}
                          <div className="lg:col-span-4 p-5 rounded-[12px] bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between space-y-4">
                            <div>
                              <p className="text-sm font-medium text-[#f7f7f8]">December 2026</p>
                              <p className="text-[11px] text-[#8b8988] mt-0.5">Start date–Now (monthly)</p>
                            </div>
                            <div className="space-y-2.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="text-[#8b8988]">Monthly SIPs</span>
                                <span className="font-mono text-[#f7f7f8]">
                                  ₹25,000 <span className="text-[#45b558]">+8.4%</span>
                                </span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#8b8988]">Avg. broker sync</span>
                                <span className="font-mono text-[#f7f7f8]">0.42s</span>
                              </div>
                              <div className="flex items-center justify-between">
                                <span className="text-[#8b8988]">Savings rate</span>
                                <span className="font-mono text-[#f7f7f8]">
                                  69.3% <span className="text-[#45b558]">+2.1%</span>
                                </span>
                              </div>
                            </div>
                            <div className="pt-3 border-t border-white/[0.08] text-[11px] text-[#8b8988]">
                              Connected: <span className="text-[#f7f7f8]">Angel One · Slice · Zerodha</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeTab === 'accounts' && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                          { tag: 'SALARY', title: 'HDFC Salary Account', sub: 'PDF & CSV Auto-Import', val: '₹2,45,000', icon: Landmark },
                          { tag: 'SMARTAPI LIVE', title: 'Angel One Demat', sub: 'CDSL · Direct API Sync', val: '₹12,84,300', icon: LineChart },
                          { tag: 'ON-CHAIN RPC', title: 'Ethereum Public Vault', sub: 'Live INR Conversion', val: '₹3,16,500', icon: Coins },
                        ].map((c) => {
                          const Icon = c.icon
                          return (
                            <div key={c.title} className="p-5 rounded-[12px] bg-[#17181a] border border-white/[0.06] space-y-3">
                              <div className="flex items-center justify-between">
                                <Icon className="w-5 h-5 text-white" />
                                <span className="font-mono text-[10px] tracking-[0.14em] text-[#00b3dd]">{c.tag}</span>
                              </div>
                              <div>
                                <p className="text-sm font-medium text-white">{c.title}</p>
                                <p className="text-xs text-[#9f9fa0] mt-0.5">{c.sub}</p>
                              </div>
                              <p className="text-xl font-mono text-white">{c.val}</p>
                            </div>
                          )
                        })}
                      </div>
                    )}

                    {activeTab === 'portfolio' && (
                      <div className="overflow-x-auto rounded-[12px] border border-white/[0.06] bg-[#17181a]">
                        <table className="table text-xs">
                          <thead>
                            <tr>
                              <th>Symbol</th>
                              <th>Broker</th>
                              <th className="text-right">Qty</th>
                              <th className="text-right">Avg Price</th>
                              <th className="text-right">Value</th>
                              <th className="text-right">P&amp;L</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              { sym: 'RELIANCE', broker: 'Angel One', qty: 25, avg: '₹2,680', val: '₹73,750', pnl: '+10.1%' },
                              { sym: 'TCS', broker: 'Angel One', qty: 12, avg: '₹3,710', val: '₹49,440', pnl: '+11.0%' },
                              { sym: 'INFY', broker: 'Zerodha', qty: 40, avg: '₹1,540', val: '₹69,200', pnl: '+12.3%' },
                            ].map((r) => (
                              <tr key={r.sym}>
                                <td className="font-mono font-medium text-white">{r.sym}</td>
                                <td className="text-[#9f9fa0]">{r.broker}</td>
                                <td className="text-right font-mono">{r.qty}</td>
                                <td className="text-right font-mono text-[#9f9fa0]">{r.avg}</td>
                                <td className="text-right font-mono text-white">{r.val}</td>
                                <td className="text-right font-mono text-[#00b3dd]">{r.pnl}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {activeTab === 'ai' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-5 rounded-[12px] bg-[#17181a] border border-white/[0.06] space-y-2.5">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#00b3dd]">
                            SCREENSHOT PARSER
                          </span>
                          <p className="text-sm text-[#f5f5f7] leading-relaxed">
                            Upload a screenshot from Angel One, Groww, or Zerodha and WealthGuard extracts every ticker, quantity, and buy price straight into your portfolio.
                          </p>
                        </div>
                        <div className="p-5 rounded-[12px] bg-[#17181a] border border-white/[0.06] space-y-2.5">
                          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#847dff]">
                            SAMPLE QUERY
                          </span>
                          <p className="text-xs font-mono text-white bg-black p-3 rounded-[8px] border border-white/[0.08]">
                            “Analyze my equity vs fixed-income exposure and monthly burn rate.”
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </ScrollPerspectiveReveal>
          </div>
        </section>

        {/* Section 3: 6 Full-Bleed Chromatic Feature Category Cards */}
        <section id="modules" className="relative overflow-hidden bg-[#0a0b0e] py-20 sm:py-28">
          <img
            src="/images/modules-bg.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none select-none"
            style={{
              maskImage:
                'radial-gradient(ellipse 90% 85% at 50% 50%, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 90% 85% at 50% 50%, rgba(0,0,0,1) 30%, rgba(0,0,0,0) 100%)',
            }}
          />
          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <ScrollReveal>
              <div className="text-center max-w-2xl mx-auto space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#9f9fa0]">
                  CURATED MODULES
                </p>
                <h2 className="font-display-serif font-light text-4xl sm:text-6xl leading-[0.94] text-white">
                  Six lenses on your <em className="italic">entire</em> net worth.
                </h2>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {CHROMATIC_MODULES.map((mod, idx) => {
                const Icon = mod.icon
                return (
                  <ScrollReveal key={mod.title} delayMs={idx * 70}>
                    <div
                      style={{ backgroundColor: mod.bg }}
                      className={`group relative overflow-hidden rounded-[30px] p-8 min-h-[280px] flex flex-col justify-between border border-white/[0.08] transition-transform duration-200 hover:-translate-y-1 ${mod.text}`}
                    >
                      <img
                        src={mod.image}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-105 pointer-events-none select-none"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 pointer-events-none"
                        style={{ background: mod.scrim }}
                      />
                      <Icon className="relative z-10 w-7 h-7 stroke-[1.6]" />
                      <div className="relative z-10 space-y-2.5 pt-8">
                        <h3 className="font-display-serif font-light text-[34px] leading-[0.95]">
                          {mod.title}
                        </h3>
                        <p className={`text-sm sm:text-base font-normal leading-[1.5] ${mod.sub}`}>
                          {mod.desc}
                        </p>
                      </div>
                    </div>
                  </ScrollReveal>
                )
              })}
            </div>
          </div>
        </section>

        {/* Section 4: Inverted Silver (#cacaca) Contrast Block + Real Ecosystem Logos */}
        <section id="ecosystem" className="bg-[#090a0b] py-20 sm:py-28">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <ScrollReveal>
              <div className="relative overflow-hidden rounded-[30px] bg-[#cacaca] text-black p-8 sm:p-12 space-y-10">
                <img
                  src="/images/ecosystem-bg.webp"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center opacity-60 pointer-events-none select-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(220,220,222,0.72) 0%, rgba(202,202,204,0.45) 100%)',
                  }}
                />
                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                  <div className="lg:col-span-7 space-y-3">
                    <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-black/70">
                      CONNECTED ECOSYSTEM
                    </p>
                    <h2 className="font-display-serif font-light text-4xl sm:text-5xl leading-[0.95] text-black">
                      Built for Indian brokers, banks, and <em className="italic">on-chain</em> vaults.
                    </h2>
                  </div>
                  <p className="lg:col-span-5 text-sm sm:text-base text-black/80 leading-[1.5]">
                    Unify Demat holdings, salary accounts, bank PDF statements, and crypto wallets without spreadsheets or hidden fees.
                  </p>
                </div>

                <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 sm:gap-3">
                  {[
                    { id: 'angelone', name: 'Angel One' },
                    { id: 'zerodha', name: 'Zerodha' },
                    { id: 'groww', name: 'Groww' },
                    { id: 'dhan', name: 'Dhan' },
                    { id: 'upstox', name: 'Upstox' },
                    { id: 'hdfc', name: 'HDFC Bank' },
                    { id: 'sbi', name: 'SBI' },
                    { id: 'icici', name: 'ICICI Bank' },
                    { id: 'bitcoin', name: 'Bitcoin' },
                    { id: 'ethereum', name: 'Ethereum' },
                    { id: 'solana', name: 'Solana' },
                    { id: 'polygon', name: 'Polygon' },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="p-3.5 rounded-[16px] bg-black/[0.06] border border-black/10 flex flex-col items-center justify-center gap-2 text-center"
                    >
                      <EcosystemLogo id={item.id} />
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-black font-medium truncate w-full">
                        {item.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>

        {/* Section 5: Closing Editorial CTA */}
        <section className="relative overflow-hidden bg-[#0f1011] py-24 sm:py-32 border-t border-white/[0.08] text-center">
          {/* Custom Generated Midnight Gallery Monoliths Backdrop */}
          <img
            src="/images/wealth-vault-art.webp"
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none select-none"
            style={{
              maskImage:
                'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,1) 20%, rgba(0,0,0,0) 100%)',
            }}
          />
          <div className="relative z-10">
            <ScrollReveal>
              <div className="max-w-2xl mx-auto px-4 space-y-6">
                <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#9f9fa0]">
                  <ShieldCheck className="w-4 h-4 text-[#00b3dd]" />
                  <span>Free to use · Zero hidden fees · 18+</span>
                </div>
                <h2 className="font-display-serif font-light text-4xl sm:text-6xl leading-[0.95] text-white">
                  <em className="italic">Simplify</em> how you see every rupee.
                </h2>
                <p className="text-base font-light text-[#9f9fa0] max-w-md mx-auto">
                  Open your encrypted WealthGuard AI workspace in under a minute.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 bg-white text-black hover:bg-[#f5f5f7] rounded-[8px] px-[18px] py-[12px] text-base font-normal transition-colors duration-200"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 border border-white text-white hover:bg-white/[0.08] rounded-[8px] px-[18px] py-[12px] text-base font-normal transition-colors duration-200"
                  >
                    <span>Log In</span>
                  </Link>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </section>
      </main>

      <div className="bg-[#090a0b]">
        <LegalFooter />
      </div>
    </div>
  )
}

export default Landing
