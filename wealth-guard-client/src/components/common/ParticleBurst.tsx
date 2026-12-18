import { useCallback, useState } from 'react'

interface Particle {
  id: number
  tx: string
  ty: string
  color: string
  size: number
}

const COLORS = ['#10b981', '#34d399', '#f59e0b', '#f4f4f5']

export function useParticleBurst() {
  const [particles, setParticles] = useState<Particle[]>([])

  const triggerBurst = useCallback(() => {
    const batch = Array.from({ length: 16 }).map((_, i) => {
      const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.3
      const dist = 36 + Math.random() * 48
      return {
        id: Date.now() + i,
        tx: `${Math.round(Math.cos(angle) * dist)}px`,
        ty: `${Math.round(Math.sin(angle) * dist)}px`,
        color: COLORS[i % COLORS.length],
        size: 5 + Math.round(Math.random() * 4),
      }
    })
    setParticles(batch)
    window.setTimeout(() => setParticles([]), 700)
  }, [])

  const ParticleLayer = () =>
    particles.length > 0 ? (
      <div className="fixed inset-0 pointer-events-none z-[70] flex items-center justify-center">
        <div className="relative">
          {particles.map((p) => (
            <span
              key={p.id}
              className="absolute rounded-full animate-particle"
              style={
                {
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.color,
                  '--tx': p.tx,
                  '--ty': p.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      </div>
    ) : null

  return { triggerBurst, ParticleLayer }
}
