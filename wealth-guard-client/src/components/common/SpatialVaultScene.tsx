import { useRef, useState } from 'react'
import { ArrowUpRight, ShieldCheck, Layers } from 'lucide-react'

export function SpatialVaultScene() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const [rot, setRot] = useState({ x: 6, y: -10 })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = sceneRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setRot({ x: 6 - py * 14, y: -10 + px * 16 })
  }

  const handleLeave = () => setRot({ x: 6, y: -10 })

  return (
    <div
      ref={sceneRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="scene-3d relative py-4 max-w-md select-none"
    >
      <div
        className="preserve-3d relative transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${rot.x.toFixed(2)}deg) rotateY(${rot.y.toFixed(2)}deg)`,
        }}
      >
        {/* Back 3D Depth Plate */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 blur-[1px]"
          style={{ transform: 'translateZ(-28px) translateX(14px) translateY(14px)' }}
        />

        {/* Primary 3D Glass Vault Card */}
        <div
          className="relative rounded-2xl bg-[#111622]/90 backdrop-blur-xl border border-white/[0.14] p-6 space-y-5 shadow-2xl"
          style={{
            transform: 'translateZ(0px)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.18), 0 30px 60px -20px rgba(0,0,0,0.85)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">Consolidated Net Worth</span>
            <span
              className="inline-flex items-center gap-1 text-xs font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 px-2.5 py-0.5 rounded-full shadow-lg"
              style={{ transform: 'translateZ(32px)' }}
            >
              <ArrowUpRight className="w-3 h-3" />
              +14.8% YTD
            </span>
          </div>

          <div
            className="text-3xl font-mono font-semibold tracking-tight text-white tabular-nums"
            style={{ transform: 'translateZ(20px)' }}
          >
            ₹48,92,400.00
          </div>

          <div className="space-y-2.5" style={{ transform: 'translateZ(14px)' }}>
            <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden flex shadow-inner">
              <div className="h-full bg-emerald-400 w-[52%]" />
              <div className="h-full bg-amber-400 w-[28%]" />
              <div className="h-full bg-zinc-400 w-[20%]" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                Equities 52%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                Fixed 28%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-zinc-400" />
                Liquid 20%
              </span>
            </div>
          </div>
        </div>

        {/* Floating 3D Security Satellite Pill */}
        <div
          className="mt-3 ml-auto w-fit rounded-xl bg-[#161C2B]/95 backdrop-blur-lg border border-white/[0.14] px-3.5 py-2 flex items-center gap-2.5 shadow-xl"
          style={{ transform: 'translateZ(38px)' }}
        >
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span className="text-[11px] font-mono text-zinc-200">AES-256 Encrypted Ledger</span>
          <Layers className="w-3.5 h-3.5 text-amber-400" />
        </div>
      </div>
    </div>
  )
}
