import { ReactNode, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

interface SwipeableRowProps {
  children: ReactNode
  onDelete: () => void
  className?: string
}

export function SwipeableRow({ children, onDelete, className = '' }: SwipeableRowProps) {
  const [offsetX, setOffsetX] = useState(0)
  const startX = useRef<number | null>(null)

  const handleTouchStart = (e: React.TouchEvent) => {
    startX.current = e.touches[0].clientX
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startX.current === null) return
    const delta = e.touches[0].clientX - startX.current
    if (delta < 0) {
      setOffsetX(Math.max(-88, delta))
    } else if (offsetX < 0) {
      setOffsetX(Math.min(0, offsetX + delta))
    }
  }

  const handleTouchEnd = () => {
    startX.current = null
    if (offsetX < -44) {
      setOffsetX(-80)
    } else {
      setOffsetX(0)
    }
  }

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-y-0 right-0 w-20 bg-rose-600 flex items-center justify-center">
        <button
          type="button"
          onClick={() => {
            setOffsetX(0)
            onDelete()
          }}
          className="w-full h-full flex flex-col items-center justify-center text-white text-[11px] font-medium gap-1"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete</span>
        </button>
      </div>
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ transform: `translateX(${offsetX}px)` }}
        className="relative bg-[#11141B] transition-transform duration-150 ease-out"
      >
        {children}
      </div>
    </div>
  )
}
