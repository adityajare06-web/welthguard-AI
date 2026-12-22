import { ReactNode, useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Bot, Coins, Landmark, LineChart, TrendingUp } from 'lucide-react'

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
        className="h-full bg-gradient-to-r from-zinc-400 via-white to-emerald-400 transition-[width] duration-75"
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
      // 0 when top enters bottom of viewport, 1 when top reaches 35% of viewport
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

  const rotateX = (1 - progress) * 13
  const scale = 0.93 + progress * 0.07
  const translateY = (1 - progress) * 28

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
    title: 'Salary & Savings',
    metric: '₹2,45,000',
    tag: 'Auto-CSV + PDF',
    delta: '+₹85k / mo',
    icon: Landmark,
    accent: 'text-sky-400',
  },
  {
    id: '02',
    tab: 'accounts' as const,
    title: 'Angel One SmartAPI',
    metric: '₹12,84,300',
    tag: 'Live Demat Sync',
    delta: '+14.8% YTD',
    icon: LineChart,
    accent: 'text-emerald-400',
  },
  {
    id: '03',
    tab: 'dashboard' as const,
    title: 'Consolidated Vault',
    metric: '₹18,45,800',
    tag: 'Real-Time Net Worth',
    delta: '69.3% Savings',
    icon: TrendingUp,
    accent: 'text-white',
  },
  {
    id: '04',
    tab: 'accounts' as const,
    title: 'Crypto On-Chain',
    metric: '₹3,16,500',
    tag: 'BTC · ETH · SOL',
    delta: 'Live RPC',
    icon: Coins,
    accent: 'text-amber-400',
  },
  {
    id: '05',
    tab: 'ai' as const,
    title: 'AI Wealth Copilot',
    metric: 'Vision + Chat',
    tag: 'Screenshot Import',
    delta: 'Instant Audit',
    icon: Bot,
    accent: 'text-emerald-300',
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

  useEffect(() => {
    if (prefersReducedMotion()) return
    let raf = 0
    const update = () => {
      const el = stageRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      // As the stage scrolls past the top of viewport, progress goes 0 -> 1
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.55)
      const scrolled = Math.max(0, 120 - rect.top)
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
    <div ref={stageRef} className="relative h-[460px] sm:h-[520px] -mt-4 mb-6">
      <div className="sticky top-24 h-[330px] sm:h-[360px] flex items-center justify-center scene-3d overflow-visible">
        <div className="relative w-full max-w-4xl h-full flex items-center justify-center preserve-3d">
          {ARC_CARDS.map((card, i) => {
            const offset = i - 2 // -2, -1, 0, 1, 2
            const spread = 1 - fold * 0.78 // fans wide at top, folds together on scroll
            const tx = offset * (typeof window !== 'undefined' && window.innerWidth < 640 ? 48 : 132) * spread
            const arcDrop = Math.abs(offset) * Math.abs(offset) * 14 * (1 - fold * 0.6)
            const cascadeY = fold * (offset + 2) * 10
            const rz = offset * 8.5 * (1 - fold * 0.88)
            const ry = -offset * 9 * (1 - fold * 0.7)
            const tz = (2 - Math.abs(offset)) * 28 - fold * Math.abs(offset) * 24
            const isHovered = hoveredIdx === i
            const scale = isHovered ? 1.07 : 1 - Math.abs(offset) * 0.045 * (0.6 + fold * 0.4)
            const zIndex = isHovered ? 30 : 20 - Math.abs(offset)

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
                  transform: `translate3d(${tx.toFixed(1)}px, ${(arcDrop + cascadeY - (isHovered ? 18 : 0)).toFixed(1)}px, ${tz.toFixed(1)}px) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(3)})`,
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.16), 0 28px 60px -18px rgba(0,0,0,0.92)',
                }}
                className="absolute w-[180px] sm:w-[228px] h-[240px] sm:h-[272px] rounded-2xl bg-[#0C0C0F]/95 backdrop-blur-xl border border-white/[0.14] hover:border-white/[0.3] p-4 sm:p-5 flex flex-col justify-between text-left transition-transform duration-200 ease-out will-change-transform cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono text-zinc-400">{card.id}</span>
                  <div className="w-8 h-8 rounded-xl bg-white/[0.06] border border-white/[0.1] flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${card.accent}`} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono text-zinc-400">{card.tag}</p>
                  <p className="text-lg sm:text-xl font-mono font-semibold text-white tracking-tight tabular-nums">
                    {card.metric}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-200 truncate">{card.title}</span>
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
