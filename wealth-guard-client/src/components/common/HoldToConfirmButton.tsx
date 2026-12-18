import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

interface HoldToConfirmButtonProps {
  onConfirm: () => void
  label?: string
  holdMs?: number
  disabled?: boolean
  className?: string
  iconOnly?: boolean
}

export function HoldToConfirmButton({
  onConfirm,
  label = 'Hold to delete',
  holdMs = 750,
  disabled = false,
  className = '',
  iconOnly = false,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0)
  const [holding, setHolding] = useState(false)
  const rafRef = useRef<number | null>(null)
  const startRef = useRef<number>(0)

  const cancelHold = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current)
    rafRef.current = null
    setHolding(false)
    setProgress(0)
  }

  const startHold = () => {
    if (disabled) return
    setHolding(true)
    startRef.current = performance.now()

    const tick = (now: number) => {
      const elapsed = now - startRef.current
      const pct = Math.min(100, (elapsed / holdMs) * 100)
      setProgress(pct)
      if (pct >= 100) {
        cancelHold()
        onConfirm()
        return
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      title={label}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-1.5 rounded-md border border-rose-500/25 bg-rose-500/10 text-rose-400 hover:bg-rose-500/15 select-none touch-none transition-colors ${
        iconOnly ? 'px-2 py-1.5' : 'px-2.5 py-1.5 text-xs font-medium'
      } ${className}`}
    >
      <span
        className="absolute inset-y-0 left-0 bg-rose-500/35 pointer-events-none transition-none"
        style={{ width: `${progress}%` }}
      />
      <Trash2 className="w-3.5 h-3.5 relative z-10 shrink-0" />
      {!iconOnly && (
        <span className="relative z-10">{holding ? 'Keep holding...' : label}</span>
      )}
    </button>
  )
}
