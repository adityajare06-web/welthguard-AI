import { useState, type CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ChevronRight,
  Menu,
  X,
  Search,
  Sparkles,
  LayoutDashboard,
  Landmark,
  LineChart,
  FileSpreadsheet,
  Bot,
  ShieldCheck,
  RefreshCw,
  ArrowUpRight,
  Paperclip,
  MoreHorizontal,
  Check,
  TrendingUp,
} from 'lucide-react'
import { LegalFooter } from '@components/common/LegalFooter'

const BACKGROUND_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_064122_c4750c0e-7476-4b44-94a2-a85a65c63bf2.mp4'

const NAV_LINKS = [
  { label: 'Overview', href: '#overview' },
  { label: 'Triage', href: '#triage' },
  { label: 'Ecosystem', href: '#ecosystem' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Security', href: '#security' },
]

const MACOS_MENU_ITEMS = ['Portfolio', 'Accounts', 'Cashflow', 'Brokers', 'AI Analyst', 'Security']

interface WorkspaceStreamItem {
  id: string
  sender: string
  subject: string
  preview: string
  time: string
  unread?: boolean
  tag: string
  badgeLetter: string
  aiSummary: string
  body: string[]
  attachment: string
}

const WORKSPACE_STREAMS: WorkspaceStreamItem[] = [
  {
    id: 'angelone',
    sender: 'Angel One SmartAPI',
    subject: 'Live Demat Holdings Synced',
    preview: '14 NSE equities & 3 mutual funds updated at live LTP...',
    time: '9:41 AM',
    unread: true,
    tag: 'Demat',
    badgeLetter: 'A',
    aiSummary:
      '14 NSE holdings synced via SmartAPI. Total equity value ₹8,42,190 (+14.6% XIRR). Tech allocation is 31% — well within target.',
    body: [
      'Your Angel One Demat account completed a live SmartAPI sync with real-time NSE LTP quotes.',
      'Top gainers this month include TCS (+6.4%), HDFC Bank (+4.1%), and Parag Parikh Flexi Cap (+3.8%).',
      'Dividend inflows of ₹4,200 were automatically matched and categorized under Passive Income.',
      '— WealthGuard Sync Engine',
    ],
    attachment: 'angelone-holdings-dec.csv',
  },
  {
    id: 'slice',
    sender: 'Slice Savings PDF',
    subject: 'Statement Parsed · 42 Entries',
    preview: 'Auto-imported incoming salary & outgoing UPI expenses...',
    time: '8:12 AM',
    unread: true,
    tag: 'Salary & UPI',
    badgeLetter: 'S',
    aiSummary:
      'Extracted ₹1,45,000 salary credit and ₹38,420 across 41 outgoing UPI & card debits. Net monthly savings rate stands at 73.5%.',
    body: [
      'Your uploaded Slice bank statement PDF was parsed with zero manual entry.',
      'Both incoming credits (+₹1,45,000) and outgoing UPI debits (-₹38,420) were categorized automatically.',
      '— WealthGuard PDF Parser',
    ],
    attachment: 'slice_statement_dec26.pdf',
  },
  {
    id: 'hdfc',
    sender: 'HDFC Salary Account',
    subject: 'Monthly Payroll Credited',
    preview: 'NEFT Salary ₹1,45,000 credited & SIPs scheduled...',
    time: 'Yesterday',
    tag: 'Salary',
    badgeLetter: 'H',
    aiSummary:
      'Monthly salary inflow detected. ₹25,000 automated SIP transfer queued for Nifty 50 Index and Flexi Cap funds.',
    body: [
      'Payroll credit of ₹1,45,000 matched against your recurring income rule.',
      'Emergency reserve remains 6.4 months of core living expenses.',
      '— WealthGuard Cashflow',
    ],
    attachment: 'hdfc-payroll-advice.pdf',
  },
  {
    id: 'zerodha',
    sender: 'Zerodha Kite',
    subject: 'Holdings & P&L Imported',
    preview: 'Equity + Coin mutual fund units reconciled cleanly...',
    time: 'Yesterday',
    tag: 'Demat',
    badgeLetter: 'Z',
    aiSummary:
      'Zerodha holdings reconciled with zero duplicate entries. Long-term capital gains eligible lots: 9 of 12 positions.',
    body: [
      'Imported 12 equity positions and 4 Coin mutual fund schemes from your Kite export.',
      '— WealthGuard Portfolio',
    ],
    attachment: 'zerodha-holdings.csv',
  },
  {
    id: 'sip',
    sender: 'SIP Engine',
    subject: 'Monthly ₹5,000 SIP Executed',
    preview: 'Parag Parikh Flexi Cap Direct Growth · NAV ₹84.12...',
    time: 'Mon',
    tag: 'SIPs',
    badgeLetter: 'P',
    aiSummary:
      '100% on-schedule SIP streak (14 consecutive months). Projected 10-year corpus at 13% CAGR: ₹12.3L.',
    body: [
      'Your recurring ₹5,000 SIP installment has been logged and reflected in your Net Worth trajectory.',
      '— WealthGuard SIPs',
    ],
    attachment: 'sip-schedule-2026.pdf',
  },
  {
    id: 'coindcx',
    sender: 'CoinDCX & Ledger',
    subject: 'BTC / ETH Valuation Updated',
    preview: 'Cold storage & exchange balances marked to INR...',
    time: 'Mon',
    tag: 'Crypto',
    badgeLetter: 'C',
    aiSummary:
      'Crypto allocation is 6.2% of total net worth — safely balanced against Indian equity and liquid cash reserves.',
    body: [
      'Live INR spot pricing applied across BTC, ETH, and SOL wallets.',
      '— WealthGuard Crypto',
    ],
    attachment: 'wallet-snapshot.json',
  },
]

const TRIAGE_GROUPS = [
  {
    title: 'Income & Salary',
    count: 4,
    dot: '#ffffff',
    items: ['HDFC Salary — ₹1,45,000', 'Dividend Credit — ₹4,200'],
  },
  {
    title: 'Investments & SIPs',
    count: 7,
    dot: '#e5e5e5',
    items: ['Angel One — 14 holdings synced', 'Nifty 50 Index SIP — ₹5,000'],
  },
  {
    title: 'Expenses & UPI',
    count: 18,
    dot: '#a3a3a3',
    items: ['Swiggy & Dining — ₹3,420', 'HDFC Credit Card — ₹12,800'],
  },
  {
    title: 'Tax & Vault',
    count: 13,
    dot: '#525252',
    items: ['ELSS 80C · AES-256 Encrypted · Audit Log'],
  },
]

const ECOSYSTEM_BRANDS = [
  'Angel One',
  'Zerodha',
  'Groww',
  'Upstox',
  'Dhan',
  'HDFC Bank',
  'Slice',
  'CoinDCX',
]

const TESTIMONIALS = [
  {
    quote:
      'WealthGuard gave me complete clarity across my Angel One Demat, Slice bank PDFs, and monthly SIPs in under five minutes.',
    name: 'Rohan Kulkarni',
    role: 'Senior Product Engineer',
    company: 'BENGALURU',
  },
  {
    quote:
      'Uploading a broker screenshot or bank PDF and watching both credits and UPI expenses categorize automatically feels like magic.',
    name: 'Ananya Deshmukh',
    role: 'Founder & Quant Analyst',
    company: 'MUMBAI',
  },
  {
    quote:
      'Finally a dark-mode wealth OS built for Indian investors — SmartAPI sync, net worth tracking, and an AI analyst that actually knows my numbers.',
    name: 'Vikramaditya Nair',
    role: 'Engineering Lead',
    company: 'PUNE',
  },
]

function LogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 256 256" fill="currentColor" className={className} aria-hidden="true">
      <path d="M 0 128 C 70.692 128 128 185.308 128 256 L 64 256 C 64 220.654 35.346 192 0 192 Z M 256 192 C 220.654 192 192 220.654 192 256 L 128 256 C 128 185.308 185.308 128 256 128 Z M 128 0 C 128 70.692 70.692 128 0 128 L 0 64 C 35.346 64 64 35.346 64 0 Z M 192 0 C 192 35.346 220.654 64 256 64 L 256 128 C 185.308 128 128 70.692 128 0 Z" />
    </svg>
  )
}

function PrimaryPillButton({
  label = 'Open WealthGuard',
  to = '/register',
  full = false,
}: {
  label?: string
  to?: string
  full?: boolean
}) {
  return (
    <Link
      to={to}
      className={`group inline-flex items-center justify-center gap-2 rounded-full bg-white text-black font-medium text-sm px-5 py-3 transition-all hover:bg-white/90 active:scale-[0.98] ${
        full ? 'w-full' : ''
      }`}
    >
      <ShieldCheck className="w-4 h-4" />
      <span>{label}</span>
      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-[1px]" />
    </Link>
  )
}

function SectionEyebrow({ label, tag }: { label: string; tag?: string }) {
  return (
    <div className="inline-flex items-center gap-2 text-xs text-white/70">
      <span className="w-1.5 h-1.5 rounded-full bg-white" />
      <span className="font-medium tracking-wide">{label}</span>
      {tag && (
        <span className="px-2 py-0.5 rounded-full border border-white/10 text-white/50 text-[11px]">
          {tag}
        </span>
      )}
    </div>
  )
}

const gradientStyle: CSSProperties = {
  backgroundImage:
    'linear-gradient(to right, #091020 0%, #0B2551 12.5%, #A4F4FD 32.5%, #00d2ff 50%, #0B2551 67.5%, #091020 87.5%, #091020 100%)',
  backgroundSize: '200% auto',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
  WebkitTextFillColor: 'transparent',
  filter: 'url(#c3-noise)',
}

export default function Landing() {
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [activeNav, setActiveNav] = useState('Overview')
  const [selectedStreamId, setSelectedStreamId] = useState('angelone')
  const [searchQuery, setSearchQuery] = useState('')
  const [yearly, setYearly] = useState(false)

  const filteredStreams = WORKSPACE_STREAMS.filter(
    (s) =>
      s.sender.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.subject.toLowerCase().includes(searchQuery.toLowerCase())
  )
  const activeStream =
    WORKSPACE_STREAMS.find((s) => s.id === selectedStreamId) || WORKSPACE_STREAMS[0]

  return (
    <div
      className="relative min-h-screen overflow-x-hidden bg-[#0c0c0c] text-white selection:bg-brand/30"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* Root SVG Noise Filter for shiny headline */}
      <svg className="hidden" aria-hidden="true">
        <defs>
          <filter id="c3-noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.35 0"
            />
            <feComposite in2="SourceGraphic" operator="in" result="noise" />
            <feBlend in="SourceGraphic" in2="noise" mode="multiply" />
          </filter>
        </defs>
      </svg>

      {/* Global Fixed Looping Background Video */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover pointer-events-none"
          src={BACKGROUND_VIDEO_URL}
        />
        <div className="absolute inset-0 bg-[#0c0c0c]/35" />
      </div>

      {/* Fixed Vertical Guide Lines at 36rem Container Edges */}
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 -translate-x-[calc(50%+36rem)] w-px bg-white/10 z-[5]" />
      <div className="hidden md:block pointer-events-none fixed inset-y-0 left-1/2 translate-x-[calc(-50%+36rem)] w-px bg-white/10 z-[5]" />

      {/* Main Content Wrapper */}
      <div className="relative z-10">
        {/* Section 1 — Navbar */}
        <motion.nav
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between"
        >
          <Link to="/" aria-label="WealthGuard AI Home" className="text-white hover:opacity-90 transition-opacity">
            <LogoMark className="w-8 h-8 text-white" />
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {NAV_LINKS.map((item, i) => (
              <motion.a
                key={item.label}
                href={item.href}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.05, duration: 0.45 }}
                className="text-white/70 text-sm font-medium hover:text-white transition-colors"
              >
                {item.label}
              </motion.a>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <PrimaryPillButton label="Open WealthGuard" to="/login" />
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden w-10 h-10 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-white"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </motion.nav>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden mx-6 mb-4 rounded-2xl border border-white/10 bg-black/80 backdrop-blur-xl p-4 space-y-3">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-medium text-white/80 hover:text-white py-1"
              >
                {item.label}
              </a>
            ))}
            <div className="pt-2 border-t border-white/10 flex flex-col gap-2">
              <PrimaryPillButton label="Open WealthGuard" to="/login" full />
            </div>
          </div>
        )}

        {/* Section 2 — Hero */}
        <section className="max-w-6xl mx-auto px-6 pt-16 md:pt-28 pb-20 text-center flex flex-col items-center">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="text-4xl md:text-7xl font-semibold tracking-tight leading-[0.9]"
          >
            <span className="block text-white">Your wealth.</span>
            <span className="block animate-shiny pb-2" style={gradientStyle}>
              Revitalized
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.7 }}
            className="mt-8 text-white/60 max-w-md text-base leading-[1.5]"
          >
            WealthGuard is the premier AI-native wealth platform for the current era. It leverages powerful AI to sync your Indian brokers, parse bank PDFs, and refine your finances into total clarity.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.6 }}
            className="mt-8 flex flex-col items-center gap-3"
          >
            <PrimaryPillButton label="Start Free Vault" to="/register" />
            <p className="text-xs text-white/40">
              Free Private Vault · Google &amp; GitHub Sign-In · Angel One SmartAPI
            </p>
          </motion.div>
        </section>

        {/* Section 3 — macOS Menu Bar Strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.6 }}
          className="h-10 bg-black/40 backdrop-blur-md border-t border-b border-white/10"
        >
          <div className="max-w-6xl mx-auto px-6 h-full flex items-center justify-between text-xs">
            <div className="flex items-center gap-5">
              <div className="flex items-center gap-2 font-semibold text-white">
                <LogoMark className="w-3.5 h-3.5 text-white" />
                <span>WealthGuard</span>
              </div>
              <div className="flex items-center gap-5 text-white/70">
                {MACOS_MENU_ITEMS.map((item, idx) => (
                  <span
                    key={item}
                    className={`${idx > 2 ? 'hidden sm:inline' : ''} ${
                      idx > 3 ? 'hidden md:inline' : ''
                    } hover:text-white transition-colors cursor-default`}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3 text-white/70">
              <Search className="w-3.5 h-3.5" />
              <span>Tue Dec 22 10:45 PM</span>
            </div>
          </div>
        </motion.div>

        {/* Section 4 — Interactive WealthGuard Workspace Mockup */}
        <section id="overview" className="max-w-6xl mx-auto px-6 py-16 md:py-24">
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0e1014]/90 backdrop-blur-2xl"
          >
            {/* Title bar */}
            <div className="h-10 px-4 border-b border-white/10 flex items-center justify-between bg-black/40">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#ff5f57]" />
                <span className="w-3 h-3 rounded-full bg-[#febc2e]" />
                <span className="w-3 h-3 rounded-full bg-[#28c840]" />
              </div>
              <span className="text-xs text-white/50">WealthGuard — Command Center</span>
              <div className="w-12" />
            </div>

            {/* Body */}
            <div className="grid grid-cols-1 md:grid-cols-12 md:h-[520px]">
              {/* Sidebar */}
              <div className="md:col-span-3 border-b md:border-b-0 md:border-r border-white/10 bg-black/30 p-4 flex flex-col justify-between">
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => navigate('/register')}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white text-black text-xs font-semibold px-3 py-2 hover:bg-white/90 transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ask WealthGuard AI</span>
                  </button>

                  <nav className="space-y-1">
                    {[
                      { label: 'Overview', icon: LayoutDashboard, count: 12 },
                      { label: 'Demat & Brokers', icon: LineChart, count: 4 },
                      { label: 'Bank & UPI', icon: Landmark },
                      { label: 'PDF Import', icon: FileSpreadsheet, count: 2 },
                      { label: 'SIPs & Goals', icon: TrendingUp },
                      { label: 'AI Analyst', icon: Bot },
                    ].map((nav) => {
                      const Icon = nav.icon
                      const isActive = activeNav === nav.label
                      return (
                        <button
                          key={nav.label}
                          type="button"
                          onClick={() => setActiveNav(nav.label)}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                            isActive
                              ? 'bg-white/10 text-white font-medium'
                              : 'text-white/60 hover:bg-white/5 hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Icon className="w-3.5 h-3.5" />
                            <span>{nav.label}</span>
                          </span>
                          {nav.count !== undefined && (
                            <span className="text-[11px] text-white/50">{nav.count}</span>
                          )}
                        </button>
                      )
                    })}
                  </nav>
                </div>

                <div className="hidden md:block pt-4 border-t border-white/10">
                  <p className="text-[10px] uppercase tracking-wider text-white/40 mb-2">
                    Buckets
                  </p>
                  <div className="space-y-1.5 text-xs text-white/70">
                    {[
                      { label: 'Salary', color: '#00d2ff' },
                      { label: 'Demat', color: '#A4F4FD' },
                      { label: 'Crypto', color: '#f59e0b' },
                      { label: 'Tax & ELSS', color: '#10b981' },
                    ].map((lbl) => (
                      <div key={lbl.label} className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: lbl.color }}
                        />
                        <span>{lbl.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Stream List */}
              <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 flex flex-col overflow-hidden">
                <div className="p-3 border-b border-white/10 flex items-center gap-2">
                  <Search className="w-3.5 h-3.5 text-white/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search accounts & syncs"
                    className="w-full bg-transparent text-xs text-white placeholder-white/40 focus:outline-none"
                  />
                </div>
                <div className="divide-y divide-white/[0.06] overflow-y-auto">
                  {filteredStreams.map((item) => {
                    const isSelected = item.id === activeStream.id
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedStreamId(item.id)}
                        className={`w-full text-left p-3.5 transition-colors ${
                          isSelected ? 'bg-white/[0.08]' : 'hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-white truncate">
                            {item.unread && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#00d2ff] shrink-0" />
                            )}
                            {item.sender}
                          </span>
                          <span className="text-[11px] text-white/40 shrink-0">{item.time}</span>
                        </div>
                        <p className="text-xs text-white/80 font-medium mt-1 truncate">
                          {item.subject}
                        </p>
                        <p className="text-[11px] text-white/45 mt-0.5 truncate">{item.preview}</p>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Detail Reader */}
              <div className="md:col-span-5 flex flex-col overflow-hidden">
                <div className="h-11 px-4 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-1">
                    {[RefreshCw, ArrowUpRight, FileSpreadsheet, ShieldCheck].map((Icon, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => navigate('/register')}
                        className="w-7 h-7 rounded-md hover:bg-white/5 flex items-center justify-center text-white/60 hover:text-white transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="w-7 h-7 rounded-md hover:bg-white/5 flex items-center justify-center text-white/60"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-5 overflow-y-auto space-y-5">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{activeStream.subject}</h3>
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00d2ff] to-[#0B2551] flex items-center justify-center text-xs font-bold text-white">
                          {activeStream.badgeLetter}
                        </div>
                        <div>
                          <p className="text-xs font-medium text-white">{activeStream.sender}</p>
                          <p className="text-[11px] text-white/45">
                            to vault · {activeStream.time}
                          </p>
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full border border-white/10 bg-white/5 text-[11px] text-white/70">
                        {activeStream.tag}
                      </span>
                    </div>
                  </div>

                  {/* AI Summary Box */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#A4F4FD] mb-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Summary by WealthGuard AI</span>
                    </div>
                    <p className="text-xs text-white/75 leading-relaxed">
                      {activeStream.aiSummary}
                    </p>
                  </div>

                  {/* Body */}
                  <div className="space-y-3 text-xs text-white/70 leading-relaxed">
                    {activeStream.body.map((para, i) => (
                      <p
                        key={i}
                        className={i === activeStream.body.length - 1 ? 'text-white/50 pt-1' : ''}
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  {/* Attachment Pill */}
                  <div className="pt-1">
                    <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03] text-xs text-white/70">
                      <Paperclip className="w-3.5 h-3.5 text-white/50" />
                      <span>{activeStream.attachment}</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Section 5 — FeatureTriage */}
        <section id="triage" className="max-w-6xl mx-auto px-6 py-20 md:py-28">
          <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <SectionEyebrow label="Auto-Triage" tag="AI-native" />
              <h2 className="mt-5 text-3xl md:text-5xl font-semibold tracking-tight leading-[1.02]">
                Clear your statements
                <br />
                in a single pass.
              </h2>
              <p className="mt-6 text-white/60 text-base leading-[1.6] max-w-md">
                WealthGuard reads every bank PDF, UPI alert, and broker holding, separates salary inflows from daily expenses, and keeps your net worth current without spreadsheets.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {[
                  'Bank PDF Parser',
                  'Angel One Sync',
                  'Screenshot OCR',
                  'SIP Tracking',
                ].map((chip) => (
                  <span
                    key={chip}
                    className="text-xs text-white/70 px-3 py-1.5 rounded-full border border-white/10 bg-white/[0.03]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="liquid-glass rounded-2xl p-5"
            >
              <p className="text-xs text-white/50 mb-4">Today · 42 entries categorized</p>
              <div className="space-y-3">
                {TRIAGE_GROUPS.map((group) => (
                  <div key={group.title} className="liquid-glass rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: group.dot }}
                        />
                        <span className="text-xs font-semibold text-white">{group.title}</span>
                      </div>
                      <span className="text-xs text-white/50">{group.count}</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {group.items.map((line) => (
                        <p key={line} className="text-xs text-white/60 truncate">
                          {line}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Section 6 — LogoCloud */}
        <section id="ecosystem" className="max-w-6xl mx-auto px-6 py-16 md:py-20">
          <p className="text-center text-xs uppercase tracking-widest text-white/40">
            Connects seamlessly with India&apos;s leading financial platforms
          </p>
          <div className="mt-10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-6 text-center">
            {ECOSYSTEM_BRANDS.map((name, i) => (
              <motion.div
                key={name}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05, duration: 0.45 }}
                className="text-sm font-semibold tracking-tight text-white/50 hover:text-white transition-colors cursor-default"
              >
                {name}
              </motion.div>
            ))}
          </div>
        </section>

        {/* Section 7 — Testimonials */}
        <section id="security" className="max-w-6xl mx-auto px-6 py-20 md:py-28 border-t border-white/10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <figure key={t.name} className="liquid-glass rounded-2xl p-6 flex flex-col justify-between">
                <blockquote className="text-sm text-white/80 leading-[1.6]">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 pt-5 border-t border-white/10">
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="text-xs text-white/50 mt-0.5">{t.role}</p>
                  <p className="text-xs text-white font-semibold tracking-wide mt-1">
                    {t.company}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Section 8 — Pricing */}
        <section id="pricing" className="c3-pricing-section">
          <svg className="hidden" aria-hidden="true">
            <defs>
              <filter id="c3-noise-pricing">
                <feTurbulence type="fractalNoise" baseFrequency="0.5" numOctaves="2" stitchTiles="stitch" />
                <feComponentTransfer>
                  <feFuncA type="linear" slope="0.075" />
                </feComponentTransfer>
                <feComposite in2="SourceGraphic" operator="in" result="noise" />
                <feBlend in="SourceGraphic" in2="noise" mode="overlay" />
              </filter>
            </defs>
          </svg>

          <div className="c3-watermark-container">
            <div className="c3-watermark-main">
              <span className="c3-watermark-line-1">Your wealth.</span>
              <span className="c3-watermark-line-2">Revitalized</span>
            </div>
          </div>

          <div className="c3-grid">
            {/* Free Tier */}
            <div className="c3-card">
              <div className="c3-tier-small">Free Vault</div>
              <div className="c3-tier-large">Free</div>
              <div className="c3-desc">
                For individual investors tracking salary, savings, UPI expenses, and Demat holdings.
              </div>
              <ul className="c3-list">
                {[
                  'Unlimited connected bank & Demat accounts',
                  'Bank statement PDF & CSV auto-import',
                  'Angel One SmartAPI live portfolio sync',
                  'AI Financial Analyst & screenshot OCR',
                  'Google & GitHub OAuth with AES-256 vault',
                ].map((feat) => (
                  <li key={feat}>
                    <span className="c3-check">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="c3-btn">
                Choose Plan
              </Link>
            </div>

            {/* Standard Tier */}
            <div className="c3-card">
              <div className="c3-tier-small">Pro Analyst</div>
              <div className="c3-tier-large">{yearly ? '₹1,999/y' : '₹199/m'}</div>
              <div className="c3-desc">
                For active traders and multi-broker portfolios needing deeper telemetry and tax exports.
              </div>
              <ul className="c3-list">
                {[
                  'Everything in Free Vault included',
                  'Multi-broker live sync (Angel One, Dhan, Upstox)',
                  'Automated SIP & dividend calendar alerts',
                  'Priority Groq Llama-3.3 70B financial insights',
                  'Full CSV & encrypted JSON archive export',
                ].map((feat) => (
                  <li key={feat}>
                    <span className="c3-check">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="c3-btn">
                Choose Plan
              </Link>
            </div>

            {/* Pro Tier */}
            <div className="c3-card c3-card-pro">
              <div className="c3-tier-small">Family Office</div>
              <div className="c3-tier-large">{yearly ? '₹4,999/y' : '₹499/m'}</div>
              <div className="c3-desc">
                For households and wealth operators managing consolidated assets, crypto, and shared goals.
              </div>
              <ul className="c3-list">
                {[
                  'Consolidated family net worth & liability ledger',
                  'Unlimited PDF & broker statement ingestion',
                  'Dedicated portfolio risk & drawdown telemetry',
                  'Custom asset buckets across INR & global USD',
                  'Currently ₹0 during WealthGuard Open Beta',
                ].map((feat) => (
                  <li key={feat}>
                    <span className="c3-check">
                      <Check className="w-3.5 h-3.5 text-white" />
                    </span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link to="/register" className="c3-btn">
                Choose Plan
              </Link>
            </div>
          </div>

          <div className="c3-toggle-wrap">
            <span className="text-xs text-white/60">Yearly</span>
            <button
              type="button"
              aria-label="Toggle yearly billing"
              onClick={() => setYearly((v) => !v)}
              className={`c3-toggle ${yearly ? 'active' : ''}`}
            >
              <span className="c3-toggle-knob" />
            </button>
          </div>
        </section>

        {/* Section 9 — FinalCTA */}
        <section className="max-w-6xl mx-auto px-6 py-20 md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="liquid-glass relative overflow-hidden rounded-3xl px-8 py-16 md:py-24 text-center"
          >
            <div
              className="pointer-events-none absolute inset-0 opacity-30"
              style={{
                background:
                  'radial-gradient(600px circle at 50% 0%, rgba(255,255,255,0.15), transparent 70%)',
              }}
            />
            <div className="relative z-10">
              <h2 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.02]">
                Close the spreadsheets.
                <br />
                Open your wealth.
              </h2>
              <p className="mt-6 text-white/60 max-w-md mx-auto text-sm leading-[1.6]">
                Join builders, founders, and investors who treat personal wealth like an engineered system — not guesswork.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <PrimaryPillButton label="Open WealthGuard" to="/register" />
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 text-white text-sm font-medium px-5 py-3 hover:bg-white/5 transition-colors"
                >
                  <span>Sign in</span>
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        </section>

        <LegalFooter />
      </div>
    </div>
  )
}
