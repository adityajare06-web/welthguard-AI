import { ReactNode, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Bot,
  Coins,
  Landmark,
  LineChart,
  PieChart,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function ScrollProgressLine() {
  const [pct, setPct] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    let raf = 0
    const update = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const next = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0
      setPct(next)
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div aria-hidden="true" className="fixed top-0 left-0 right-0 h-[2px] z-50 pointer-events-none bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-zinc-400 via-[#F5F2EB] to-emerald-400 transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      />
    </div>
  )
}

export function ScrollReveal({
  children,
  delayMs = 0,
  className = '',
}: {
  children: ReactNode
  delayMs?: number
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(() => prefersReducedMotion())

  useEffect(() => {
    if (visible) return
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          obs.disconnect()
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [visible])

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out will-change-transform ${
        visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-7 scale-[0.97]'
      } ${className}`}
      style={{ transitionDelay: `${delayMs}ms` }}
    >
      {children}
    </div>
  )
}

export function ScrollPerspectiveReveal({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(() => (prefersReducedMotion() ? 1 : 0.15))

  useEffect(() => {
    if (prefersReducedMotion()) {
      setProgress(1)
      return
    }
    let raf = 0
    const update = () => {
      const el = ref.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vh = window.innerHeight
      const raw = (vh - rect.top) / (vh * 0.65)
      setProgress(Math.min(1, Math.max(0, raw)))
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const rotateX = (1 - progress) * 14
  const scale = 0.92 + progress * 0.08
  const translateY = (1 - progress) * 32

  return (
    <div ref={ref} className={`scene-3d ${className}`}>
      <div
        className="will-change-transform transition-transform duration-150 ease-out"
        style={{
          transform: `perspective(1400px) rotateX(${rotateX.toFixed(2)}deg) translateY(${translateY.toFixed(1)}px) scale(${scale.toFixed(3)})`,
          transformOrigin: 'center top',
        }}
      >
        {children}
      </div>
    </div>
  )
}

const ARC_CARDS = [
  {
    id: '01',
    tab: 'accounts' as const,
    title: 'Salary & UPI',
    metric: '₹2,45,000',
    tag: 'Auto-CSV + PDF',
    delta: '+₹85k / mo',
    icon: Landmark,
    image: '/images/arc-salary.webp',
    tint: 'from-sky-500/20 to-zinc-900/90',
    accent: 'text-sky-400',
    pill: null,
  },
  {
    id: '02',
    tab: 'accounts' as const,
    title: 'Angel One SmartAPI',
    metric: '₹12,84,300',
    tag: 'Live Demat Sync',
    delta: '+14.8% YTD',
    icon: LineChart,
    image: '/images/arc-angelone.svg',
    tint: 'from-emerald-500/20 to-zinc-900/90',
    accent: 'text-emerald-400',
    pill: { text: '@angelone', cls: 'bg-emerald-400 text-black -rotate-6 -top-3 right-3' },
  },
  {
    id: '03',
    tab: 'portfolio' as const,
    title: 'SIP & Mutual Funds',
    metric: '₹4,12,000',
    tag: 'AMFI + CAS Sync',
    delta: '+16.2% XIRR',
    icon: PieChart,
    image: '/images/arc-sip.webp',
    tint: 'from-amber-500/20 to-zinc-900/90',
    accent: 'text-amber-300',
    pill: null,
  },
  {
    id: '04',
    tab: 'dashboard' as const,
    title: 'Consolidated Vault',
    metric: '₹18,45,800',
    tag: 'Real-Time Net Worth',
    delta: '69.3% Saved',
    icon: TrendingUp,
    image: '/images/wealth-vault-art.webp',
    tint: 'from-[#F5F2EB]/15 to-zinc-900/95',
    accent: 'text-[#F5F2EB]',
    pill: null,
  },
  {
    id: '05',
    tab: 'accounts' as const,
    title: 'Crypto On-Chain',
    metric: '₹3,16,500',
    tag: 'BTC · ETH · SOL',
    delta: 'Live RPC',
    icon: Coins,
    image: '/images/lens-crypto.webp',
    tint: 'from-violet-500/20 to-zinc-900/90',
    accent: 'text-violet-300',
    pill: { text: '@onchain', cls: 'bg-indigo-300 text-black rotate-6 -top-3 left-3' },
  },
  {
    id: '06',
    tab: 'portfolio' as const,
    title: 'Risk Shield',
    metric: '94 / 100',
    tag: 'AES-256 + 2FA',
    delta: 'Protected',
    icon: ShieldCheck,
    image: '/images/arc-risk.svg',
    tint: 'from-teal-500/20 to-zinc-900/90',
    accent: 'text-teal-300',
    pill: null,
  },
  {
    id: '07',
    tab: 'ai' as const,
    title: 'AI Wealth Copilot',
    metric: 'Vision + Chat',
    tag: 'Screenshot Import',
    delta: 'Instant',
    icon: Bot,
    image: '/images/arc-copilot.webp',
    tint: 'from-rose-500/15 to-zinc-900/90',
    accent: 'text-rose-300',
    pill: { text: '@ai.copilot', cls: 'bg-amber-300 text-black rotate-3 -bottom-3 right-3' },
  },
]

export function ScrollFanArcStage({
  onSelectTab,
}: {
  onSelectTab?: (tab: 'dashboard' | 'accounts' | 'portfolio' | 'ai') => void
}) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [fold, setFold] = useState(0)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  )

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640)
    window.addEventListener('resize', onResize, { passive: true })
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (prefersReducedMotion()) return
    let raf = 0
    const update = () => {
      const el = stageRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.5)
      const scrolled = Math.max(0, 110 - rect.top)
      setFold(Math.min(1, Math.max(0, scrolled / total)))
    }
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  return (
    <div ref={stageRef} className="relative h-[380px] sm:h-[540px] -mt-2 mb-4 overflow-x-clip">
      <div className="sticky top-20 h-[310px] sm:h-[380px] flex items-center justify-center scene-3d overflow-visible">
        <div className="relative w-full max-w-5xl h-full flex items-center justify-center preserve-3d">
          {ARC_CARDS.map((card, i) => {
            const offset = i - 3 // -3, -2, -1, 0, 1, 2, 3
            const spread = 1 - fold * 0.82
            const stepX = isMobile ? 24 : 108
            const tx = offset * stepX * spread
            const arcDrop = offset * offset * 8.5 * (1 - fold * 0.65)
            const cascadeY = fold * (offset + 3) * 8
            const rz = offset * 6.5 * (1 - fold * 0.9)
            const ry = -offset * 7.5 * (1 - fold * 0.72)
            const tz = (3 - Math.abs(offset)) * 22 - fold * Math.abs(offset) * 20
            const isHovered = hoveredIdx === i
            const scale = isHovered ? 1.08 : 1 - Math.abs(offset) * 0.038 * (0.65 + fold * 0.35)
            const zIndex = isHovered ? 40 : 25 - Math.abs(offset)

            const Icon = card.icon

            return (
              <button
                key={card.id}
                type="button"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => {
                  onSelectTab?.(card.tab)
                  document.getElementById('showcase-preview')?.scrollIntoView({ behavior: 'smooth' })
                }}
                style={{
                  zIndex,
                  transform: `translate3d(${tx.toFixed(1)}px, ${(arcDrop + cascadeY - (isHovered ? 22 : 0)).toFixed(1)}px, ${tz.toFixed(1)}px) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.18), 0 30px 64px -18px rgba(0,0,0,0.95)',
                }}
                className={`absolute w-[156px] sm:w-[204px] h-[220px] sm:h-[264px] rounded-2xl bg-gradient-to-b ${card.tint} backdrop-blur-xl border border-white/[0.15] hover:border-white/[0.35] p-4 sm:p-5 flex flex-col justify-between text-left transition-transform duration-200 ease-out will-change-transform cursor-pointer`}
              >
                <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none select-none">
                  <img
                    src={card.image}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center opacity-70"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(8,8,12,0.52) 0%, rgba(8,8,12,0.34) 45%, rgba(8,8,12,0.82) 100%)',
                    }}
                  />
                </div>

                {card.pill && (
                  <span
                    className={`absolute z-20 px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold shadow-lg ${card.pill.cls}`}
                  >
                    {card.pill.text}
                  </span>
                )}

                <div className="relative z-10 flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-400">{card.id}</span>
                  <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/[0.12] flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${card.accent}`} />
                  </div>
                </div>

                <div className="relative z-10 space-y-1">
                  <p className="text-[10px] sm:text-[11px] font-mono text-zinc-300/80">{card.tag}</p>
                  <p className="text-base sm:text-xl font-mono font-semibold text-[#F5F2EB] tracking-tight tabular-nums">
                    {card.metric}
                  </p>
                </div>

                <div className="relative z-10 pt-2.5 border-t border-white/[0.1] flex items-center justify-between gap-1.5">
                  <span className="text-[11px] sm:text-xs font-medium text-zinc-100 truncate">
                    {card.title}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-mono text-emerald-400 shrink-0">
                    <ArrowUpRight className="w-3 h-3" />
                    {card.delta}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
