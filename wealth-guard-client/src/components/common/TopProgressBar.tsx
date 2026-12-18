import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useIsFetching, useIsMutating } from '@tanstack/react-query'

export function TopProgressBar() {
  const location = useLocation()
  const isFetching = useIsFetching()
  const isMutating = useIsMutating()
  const [routeLoading, setRouteLoading] = useState(false)
  const [progress, setProgress] = useState(0)

  const active = isFetching > 0 || isMutating > 0 || routeLoading

  useEffect(() => {
    setRouteLoading(true)
    setProgress(35)
    const t1 = window.setTimeout(() => setProgress(80), 120)
    const t2 = window.setTimeout(() => {
      setProgress(100)
      setRouteLoading(false)
    }, 320)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [location.pathname])

  useEffect(() => {
    if (isFetching > 0 || isMutating > 0) {
      setProgress(65)
    } else if (!routeLoading) {
      setProgress(100)
    }
  }, [isFetching, isMutating, routeLoading])

  if (!active && progress >= 100) return null

  return (
    <div className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none bg-transparent">
      <div
        className="h-full bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 transition-all duration-300 ease-out shadow-[0_0_8px_rgba(16,185,129,0.6)]"
        style={{ width: `${active ? Math.max(progress, 30) : 100}%` }}
      />
    </div>
  )
}
