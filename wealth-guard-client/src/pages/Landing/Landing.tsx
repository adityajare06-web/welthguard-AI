import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BrandLogo } from '@components/common/BrandLogo'
import { AmbientBackground } from '@components/common/AmbientBackground'
import { SatinShaderCanvas } from '@components/common/SatinShaderCanvas'
import { LegalFooter } from '@components/common/LegalFooter'
import { TiltCard } from '@components/common/TiltCard'
import { EcosystemLogo } from '@components/common/BrandEcosystemLogos'
import {
  ScrollProgressLine,
  ScrollFanArcStage,
  ScrollPerspectiveReveal,
  ScrollReveal,
} from '@components/common/ScrollChoreography'
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  TrendingUp,
  ShieldCheck,
  Sparkles,
  Landmark,
  LineChart,
  Coins,
  Bot,
  CheckCircle2,
  Lock,
} from 'lucide-react'

type PreviewTab = 'dashboard' | 'accounts' | 'portfolio' | 'ai'

export function Landing() {
  const [activeTab, setActiveTab] = useState<PreviewTab>('dashboard')

  return (
    <div className="relative min-h-screen text-zinc-100 selection:bg-white/20 selection:text-white">
      <ScrollProgressLine />
      <SatinShaderCanvas />
      <AmbientBackground variant="landing" />

      {/* Oeuvre-Style Floating Editorial Navigation */}
      <header className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <Link
          to="/"
          aria-label="WealthGuard AI Home"
          className="inline-flex items-center px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.1] backdrop-blur-md hover:border-white/[0.2] transition-colors"
        >
          <BrandLogo size="sm" badge="Private" />
        </Link>

        <nav aria-label="Primary sections" className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
          <a href="#showcase-preview" className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white transition-colors">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Live Preview</span>
          </a>
          <a href="#features" className="hover:text-white transition-colors">
            Features
          </a>
          <a href="#ai-analyst" className="hover:text-white transition-colors">
            AI Analyst
          </a>
          <Link to="/privacy" className="hover:text-white transition-colors">
            Privacy
          </Link>
        </nav>

        <div className="flex items-center gap-3 text-sm font-medium">
          <Link to="/login" className="text-xs sm:text-sm text-zinc-300 hover:text-white transition-colors">
            Sign in
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center justify-center rounded-full bg-[#F5F2EB] text-zinc-950 hover:bg-white text-xs font-semibold py-2 px-4 shadow-lg transition-all active:scale-[0.98]"
          >
            Get Started
          </Link>
        </div>
      </header>

      <main id="main-content" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero */}
        <section className="max-w-3xl mx-auto text-center pt-12 pb-6 sm:pt-16 sm:pb-8 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            WealthGuard AI · Private Wealth OS
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.06] bg-gradient-to-b from-white to-zinc-400 bg-clip-text text-transparent">
            Unleash the power of intuitive wealth intelligence
          </h1>

          <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Consolidate Salary &amp; Savings accounts, Indian Demat brokers like Angel One, Dhan &amp; Upstox, and Crypto wallets in one encrypted workspace. Simple. Real-time. Zero hidden fees.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link to="/register" className="btn-primary py-2.5 px-6 text-sm">
              <span>Create Free Account</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="#intro" className="btn-secondary py-2.5 px-5 text-sm group">
              <span>Learn more</span>
              <ArrowDown className="w-4 h-4 transition-transform group-hover:translate-y-0.5" />
            </a>
          </div>
        </section>

        {/* Oeuvre-Inspired 3D Fanned Card Arc (folds & cascades on scroll) */}
        <ScrollFanArcStage onSelectTab={setActiveTab} />

        {/* Interactive Multi-Screen Product Showcase */}
        <section id="showcase-preview" aria-label="Interactive Application Preview" className="pb-20 sm:pb-28">
          <ScrollPerspectiveReveal>
          <div className="rounded-2xl bg-[#0C0C0F]/95 border border-white/[0.12] shadow-2xl overflow-hidden">
            {/* Browser Chrome + Screen Switcher Tabs */}
            <div className="px-4 py-3 border-b border-white/[0.08] bg-[#09090C] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
                <span className="ml-2 text-[11px] font-mono text-zinc-400">
                  app.wealthguard.ai / preview
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'accounts', label: 'Accounts & Angel One' },
                  { id: 'portfolio', label: 'Portfolio & Net Worth' },
                  { id: 'ai', label: 'AI Analyst' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as PreviewTab)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                      activeTab === tab.id
                        ? 'bg-white text-black'
                        : 'text-zinc-400 hover:text-white bg-white/[0.04]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Interactive Preview Body */}
            <div className="p-5 sm:p-8 space-y-6">
              {activeTab === 'dashboard' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-4 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Net Inbound</span>
                        <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-xl font-mono font-semibold text-white tabular-nums">₹2,09,000</p>
                      <p className="text-[11px] text-emerald-400 font-mono">Salary + Dividends</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Net Outbound</span>
                        <ArrowDownRight className="w-4 h-4 text-rose-400" />
                      </div>
                      <p className="text-xl font-mono font-semibold text-white tabular-nums">₹64,250</p>
                      <p className="text-[11px] text-zinc-400 font-mono">Categorized UPI &amp; Bills</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Net Cash Flow</span>
                        <Wallet className="w-4 h-4 text-emerald-400" />
                      </div>
                      <p className="text-xl font-mono font-semibold text-emerald-400 tabular-nums">+₹1,44,750</p>
                      <p className="text-[11px] text-zinc-400 font-mono">69.3% savings rate</p>
                    </div>
                    <div className="p-4 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-1">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Portfolio Corpus</span>
                        <TrendingUp className="w-4 h-4 text-zinc-200" />
                      </div>
                      <p className="text-xl font-mono font-semibold text-white tabular-nums">₹18,45,800</p>
                      <p className="text-[11px] text-emerald-400 font-mono">+14.8% unrealized</p>
                    </div>
                  </div>

                  {/* Mock Dual-Curve Cashflow Chart */}
                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-400">
                          Cashflow &amp; Settlement Telemetry (Sample Preview)
                        </p>
                        <p className="text-sm font-semibold text-white mt-0.5">
                          Monthly Income vs Outflows
                        </p>
                      </div>
                      <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                        Live Sync Ready
                      </span>
                    </div>
                    <svg viewBox="0 0 800 180" className="w-full h-40 overflow-visible" aria-hidden="true">
                      {[40, 85, 130].map((y) => (
                        <line key={y} x1="0" y1={y} x2="800" y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
                      ))}
                      <path
                        d="M 0 135 C 90 120, 150 90, 240 95 C 330 100, 410 55, 500 62 C 590 70, 680 35, 800 22"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="2.5"
                      />
                      <path
                        d="M 0 155 C 90 150, 160 142, 240 148 C 330 154, 410 132, 500 138 C 590 144, 680 126, 800 118"
                        fill="none"
                        stroke="#71717A"
                        strokeWidth="1.75"
                        strokeDasharray="4 4"
                      />
                    </svg>
                  </div>
                </div>
              )}

              {activeTab === 'accounts' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between">
                      <Landmark className="w-5 h-5 text-zinc-200" />
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300">
                        Salary
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">HDFC Salary Account</p>
                      <p className="text-xs font-mono text-zinc-400">Auto-CSV &amp; Salary Rules</p>
                    </div>
                    <p className="text-xl font-mono font-semibold text-white">₹2,45,000</p>
                  </div>

                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between">
                      <LineChart className="w-5 h-5 text-emerald-400" />
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                        SmartAPI Live
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Angel One Demat</p>
                      <p className="text-xs font-mono text-zinc-400">CDSL · Live API Holdings</p>
                    </div>
                    <p className="text-xl font-mono font-semibold text-white">₹12,84,300</p>
                  </div>

                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-3">
                    <div className="flex items-center justify-between">
                      <Coins className="w-5 h-5 text-zinc-200" />
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300">
                        On-Chain
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">Ethereum Public Vault</p>
                      <p className="text-xs font-mono text-zinc-400">Live RPC + INR Sync</p>
                    </div>
                    <p className="text-xl font-mono font-semibold text-white">₹3,16,500</p>
                  </div>
                </div>
              )}

              {activeTab === 'portfolio' && (
                <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#09090C]">
                  <table className="table text-xs">
                    <thead>
                      <tr>
                        <th>Symbol</th>
                        <th>Broker</th>
                        <th className="text-right">Qty</th>
                        <th className="text-right">Avg Price</th>
                        <th className="text-right">Current Value</th>
                        <th className="text-right">P&amp;L</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { sym: 'RELIANCE', broker: 'Angel One', qty: 25, avg: '₹2,680', val: '₹73,750', pnl: '+10.1%' },
                        { sym: 'TCS', broker: 'Angel One', qty: 12, avg: '₹3,710', val: '₹49,440', pnl: '+11.0%' },
                        { sym: 'INFY', broker: 'Zerodha', qty: 40, avg: '₹1,540', val: '₹69,200', pnl: '+12.3%' },
                      ].map((row) => (
                        <tr key={row.sym}>
                          <td className="font-mono font-semibold text-white">{row.sym}</td>
                          <td className="text-zinc-400">{row.broker}</td>
                          <td className="text-right font-mono">{row.qty}</td>
                          <td className="text-right font-mono text-zinc-300">{row.avg}</td>
                          <td className="text-right font-mono text-white">{row.val}</td>
                          <td className="text-right font-mono text-emerald-400">{row.pnl}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {activeTab === 'ai' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                      <Bot className="w-4 h-4 text-emerald-400" />
                      <span>AI Screenshot Importer</span>
                    </div>
                    <p className="text-sm text-zinc-200 leading-relaxed">
                      Upload a screenshot from Angel One, Groww, or Zerodha and WealthGuard extracts every ticker, quantity, and average buy price straight into your portfolio.
                    </p>
                  </div>
                  <div className="p-5 rounded-xl bg-[#09090C] border border-white/[0.08] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                      <Sparkles className="w-4 h-4 text-zinc-200" />
                      <span>Sample Query</span>
                    </div>
                    <p className="text-xs font-mono text-zinc-300 bg-white/[0.04] p-3 rounded-lg border border-white/[0.06]">
                      “How much of my portfolio is exposed to large-cap IT, and what is my monthly savings rate?”
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
          </ScrollPerspectiveReveal>
        </section>

        {/* Editorial Intro Split */}
        <ScrollReveal>
        <section id="intro" className="py-16 md:py-24 border-t border-white/[0.08] grid md:grid-cols-2 gap-8 items-start">
          <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
            Who said wealth tracking has to be spreadsheets?
          </h2>
          <p className="text-base sm:text-lg text-zinc-400 leading-relaxed">
            Managing salary credits, daily UPI expenses, multiple Indian Demat brokers, and crypto wallets shouldn&apos;t require stitching five apps together.{' '}
            <span className="text-zinc-100 font-medium">
              WealthGuard AI unifies every account in one fast, private, zero-noise command center.
            </span>
          </p>
        </section>
        </ScrollReveal>

        {/* Feature Bento Grid */}
        <section id="features" className="py-16 md:py-24 space-y-10">
          <ScrollReveal>
          <div className="max-w-xl space-y-3">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
              Everything you need. Nothing you don&apos;t.
            </h2>
            <p className="text-base text-zinc-400">
              Built as a <span className="text-zinc-200 font-medium">flexible financial toolkit</span> for Indian &amp; global investors.
            </p>
          </div>
          </ScrollReveal>

          <ScrollReveal delayMs={100}>
          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5 scene-3d">
            {/* Card 1: Analytics Vignette */}
            <TiltCard className="md:col-span-2 lg:col-span-4 p-6 flex flex-col justify-between min-h-[340px]">
              <div className="rounded-xl bg-[#09090C] border border-white/[0.08] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono text-zinc-400">Today · Cashflow</span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                    <TrendingUp className="w-3 h-3" /> +18.4%
                  </span>
                </div>
                <div className="text-lg font-mono font-semibold text-white">₹1,44,750</div>
                <svg viewBox="0 0 240 64" className="w-full h-14 overflow-visible" aria-hidden="true">
                  <defs>
                    <linearGradient id="bentoSpark" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 54 C30 48, 55 38, 85 40 C115 42, 145 20, 175 24 C205 28, 225 10, 240 6 L240 64 L0 64 Z"
                    fill="url(#bentoSpark)"
                  />
                  <path
                    d="M0 54 C30 48, 55 38, 85 40 C115 42, 145 20, 175 24 C205 28, 225 10, 240 6"
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2"
                  />
                </svg>
              </div>
              <div className="space-y-1.5 pt-6">
                <h3 className="text-base font-semibold text-white">Insights at your fingertips</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Real-time cashflow, category allocations, and net worth growth with instant date-range filtering.
                </p>
              </div>
            </TiltCard>

            {/* Card 2: Angel One & Broker Sync Vignette */}
            <TiltCard className="md:col-span-2 lg:col-span-4 p-6 flex flex-col justify-between min-h-[340px]">
              <div className="rounded-xl bg-[#09090C] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold flex items-center justify-center">
                      AO
                    </span>
                    <span className="text-xs font-medium text-white">Angel One SmartAPI</span>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                {[
                  { sym: 'RELIANCE', val: '₹73,750', chg: '+2.4%' },
                  { sym: 'TCS', val: '₹49,440', chg: '+1.8%' },
                  { sym: 'HDFCBANK', val: '₹38,200', chg: '+0.9%' },
                ].map((s) => (
                  <div key={s.sym} className="flex items-center justify-between text-xs font-mono">
                    <span className="text-zinc-200">{s.sym}</span>
                    <div className="flex items-center gap-2.5">
                      <span className="text-zinc-400">{s.val}</span>
                      <span className="text-emerald-400">{s.chg}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-6">
                <h3 className="text-base font-semibold text-white">Direct Angel One &amp; Broker Sync</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Connect Angel One SmartAPI, Dhan, or Upstox — or import CSVs from Zerodha and Groww in seconds.
                </p>
              </div>
            </TiltCard>

            {/* Card 3: Stacked Bank & Salary Alert Feed */}
            <TiltCard className="md:col-span-2 lg:col-span-4 p-6 flex flex-col justify-between min-h-[340px]">
              <div className="space-y-2">
                {[
                  { tag: 'Just now', title: 'Monthly Salary Credited', amt: '+₹85,000', bull: true },
                  { tag: '14m ago', title: 'Swiggy UPI · Food', amt: '-₹450', bull: false },
                  { tag: '2h ago', title: 'House Rent · Housing', amt: '-₹18,500', bull: false },
                ].map((a) => (
                  <div
                    key={a.title}
                    className="p-2.5 rounded-xl bg-[#09090C] border border-white/[0.08] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono text-zinc-500">{a.tag}</p>
                      <p className="text-xs font-medium text-zinc-200 truncate">{a.title}</p>
                    </div>
                    <span
                      className={`text-xs font-mono font-semibold shrink-0 ${
                        a.bull ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {a.amt}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-6">
                <h3 className="text-base font-semibold text-white">Auto-Categorized Salary &amp; UPI</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Drop bank CSVs or SMS alerts to automatically tag Salary, Food, Rent, Utilities, and SIPs.
                </p>
              </div>
            </TiltCard>

            {/* Card 4: Connected Logo Ecosystem Grid */}
            <TiltCard className="md:col-span-3 lg:col-span-7 p-6 flex flex-col justify-between min-h-[290px]">
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                {[
                  { id: 'angelone', name: 'Angel One' },
                  { id: 'zerodha', name: 'Zerodha' },
                  { id: 'groww', name: 'Groww' },
                  { id: 'dhan', name: 'Dhan' },
                  { id: 'upstox', name: 'Upstox' },
                  { id: 'hdfc', name: 'HDFC Bank' },
                  { id: 'sbi', name: 'SBI' },
                  { id: 'icici', name: 'ICICI' },
                  { id: 'bitcoin', name: 'Bitcoin' },
                  { id: 'ethereum', name: 'Ethereum' },
                  { id: 'solana', name: 'Solana' },
                  { id: 'polygon', name: 'Polygon' },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="p-2.5 rounded-xl bg-[#09090C] border border-white/[0.08] flex flex-col items-center justify-center gap-1.5 text-center hover:border-white/[0.18] transition-colors"
                  >
                    <EcosystemLogo id={item.id} />
                    <span className="text-[10px] font-mono text-zinc-300 truncate w-full">{item.name}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-6">
                <h3 className="text-base font-semibold text-white">Connect all your accounts</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Unify Indian banks, Demat brokers, and public on-chain crypto wallets under one consolidated balance sheet.
                </p>
              </div>
            </TiltCard>

            {/* Card 5: Command & Control Vignette */}
            <TiltCard className="md:col-span-3 lg:col-span-5 p-6 flex flex-col justify-between min-h-[290px]">
              <div className="rounded-xl bg-[#09090C] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-mono text-zinc-400 pb-2 border-b border-white/[0.06]">
                  <span className="flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    Vault Controls
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">⌘ K</span>
                </div>
                {[
                  { label: 'Enable 2FA Authenticator', key: 'MFA' },
                  { label: 'Export All Records (CSV)', key: 'CSV' },
                  { label: 'Delete Account & Data', key: 'DEL' },
                ].map((cmd) => (
                  <div
                    key={cmd.label}
                    className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.05]"
                  >
                    <span className="text-zinc-300">{cmd.label}</span>
                    <span className="text-[10px] font-mono text-zinc-500">{cmd.key}</span>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 pt-6">
                <h3 className="text-base font-semibold text-white">You&apos;re in control</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Zero dark patterns, zero hidden fees, 1-click data export, and instant account deletion requests.
                </p>
              </div>
            </TiltCard>
          </div>
          </ScrollReveal>
        </section>

        {/* AI Analyst Showcase */}
        <ScrollReveal delayMs={80}>
        <section id="ai-analyst" className="py-16 md:py-24 space-y-10 border-t border-white/[0.08]">
          <div className="max-w-xl space-y-3">
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
              Meet your AI Analyst
            </h2>
            <p className="text-base text-zinc-400">
              Ask natural questions about your holdings, FD/SIP goals, or upload a broker screenshot to import stocks automatically.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-6 flex flex-col justify-between space-y-6">
              <div className="rounded-xl bg-[#09090C] border border-white/[0.08] p-4 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Screenshot Parsed
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500">Angel One.png</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {['TATAGOLD · 15x', 'AONEGOLD · 7x', 'SILVERCASE · 4x'].map((p) => (
                    <span key={p} className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-mono text-emerald-300">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-white">Import holdings from a screenshot</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Snap a screenshot of your Angel One or broker holdings tab and let AI parse every stock symbol, quantity, and average price into your portfolio.
                </p>
              </div>
            </div>

            <div className="card p-6 flex flex-col justify-between space-y-6">
              <div className="rounded-xl bg-[#09090C] border border-white/[0.08] p-4 space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.05] border border-white/[0.1] text-xs text-zinc-200">
                  <Bot className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Hey! How can I help with your wealth today?</span>
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#0C0C0F] border border-white/[0.08]">
                  <span className="text-xs font-mono text-zinc-400 truncate">
                    Analyze my portfolio risk &amp; suggest SIPs...
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white text-black text-[11px] font-semibold shrink-0">
                    Ask AI
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-white">Clear, structured answers</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Get concise tables and actionable breakdowns for asset allocation, emergency runway, and debt-to-asset ratios.
                </p>
              </div>
            </div>
          </div>
        </section>
        </ScrollReveal>

        {/* Final Conversion CTA */}
        <ScrollReveal delayMs={80}>
        <section className="py-20 md:py-28 border-t border-white/[0.08] text-center">
          <div className="max-w-xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Free to use · No hidden fees · Built for 18+</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-[1.08] bg-gradient-to-b from-white to-zinc-500 bg-clip-text text-transparent">
              See where intelligent finance can take you.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Create your private WealthGuard AI workspace in under a minute.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link to="/register" className="btn-primary py-2.5 px-6 text-sm">
                Get Started Free
              </Link>
              <Link to="/login" className="btn-secondary py-2.5 px-6 text-sm">
                Sign In
              </Link>
            </div>
          </div>
        </section>
        </ScrollReveal>
      </main>

      <LegalFooter />
    </div>
  )
}

export default Landing
