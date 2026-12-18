import { useRef, useState } from 'react'
import { ArrowUpRight, ShieldCheck, Layers } from 'lucide-react'

export function SpatialVaultScene() {
  const sceneRef = useRef<HTMLDivElement>(null)
  const [rot, setRot] = useState({ x: 5, y: -9 })

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = sceneRef.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rect = el.getBoundingClientRect()
    const px = (e.clientX - rect.left) / rect.width - 0.5
    const py = (e.clientY - rect.top) / rect.height - 0.5
    setRot({ x: 5 - py * 12, y: -9 + px * 14 })
  }

  const handleLeave = () => setRot({ x: 5, y: -9 })

  return (
    <div
      ref={sceneRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className="scene-3d relative py-3 max-w-md select-none"
    >
      <div
        className="preserve-3d relative transition-transform duration-300 ease-out"
        style={{
          transform: `rotateX(${rot.x.toFixed(2)}deg) rotateY(${rot.y.toFixed(2)}deg)`,
        }}
      >
        {/* Monochrome Metallic Depth Plate */}
        <div
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl bg-white/[0.03] border border-white/[0.08]"
          style={{ transform: 'translateZ(-26px) translateX(12px) translateY(12px)' }}
        />

        {/* Primary Monochrome 3D Glass Card */}
        <div
          className="relative rounded-2xl bg-[#0C0C0F]/95 backdrop-blur-xl border border-white/[0.12] p-6 space-y-5"
          style={{
            transform: 'translateZ(0px)',
            boxShadow:
              'inset 0 1px 0 rgba(255,255,255,0.14), 0 32px 64px -22px rgba(0,0,0,0.95)',
          }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-400">
              01 / Consolidated Vault
            </span>
            <span
              className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-200 bg-white/[0.06] border border-white/[0.12] px-2.5 py-0.5 rounded-full"
              style={{ transform: 'translateZ(30px)' }}
            >
              <ArrowUpRight className="w-3 h-3 text-zinc-300" />
              +14.8% YTD
            </span>
          </div>

          <div
            className="text-3xl font-mono font-semibold tracking-tight text-white tabular-nums"
            style={{ transform: 'translateZ(18px)' }}
          >
            ₹48,92,400.00
          </div>

          <div className="space-y-2.5" style={{ transform: 'translateZ(12px)' }}>
            <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden flex">
              <div className="h-full bg-white w-[52%]" />
              <div className="h-full bg-zinc-400 w-[28%]" />
              <div className="h-full bg-zinc-600 w-[20%]" />
            </div>
            <div className="flex items-center justify-between text-[11px] text-zinc-400 font-mono">
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                Equities 52%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                Fixed 28%
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-600" />
                Liquid 20%
              </span>
            </div>
          </div>
        </div>

        {/* Floating 3D Security Satellite Pill */}
        <div
          className="mt-3 ml-auto w-fit rounded-full bg-[#111115]/95 backdrop-blur-lg border border-white/[0.12] px-3.5 py-1.5 flex items-center gap-2 shadow-xl"
          style={{ transform: 'translateZ(34px)' }}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-zinc-200" />
          <span className="text-[11px] font-mono text-zinc-300">AES-256 Encrypted Ledger</span>
          <Layers className="w-3.5 h-3.5 text-zinc-500" />
        </div>
      </div>
    </div>
  )
}
