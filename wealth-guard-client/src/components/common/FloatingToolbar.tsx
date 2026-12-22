import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  MessageSquare,
  Sun,
  Moon,
  ArrowUp,
} from 'lucide-react'

interface FloatingToolbarProps {
  resolvedTheme: 'dark' | 'light'
  onToggleTheme: () => void
}

export function FloatingToolbar({ resolvedTheme, onToggleTheme }: FloatingToolbarProps) {
  const location = useLocation()

  const items = [
    { href: '/dashboard', icon: LayoutDashboard, label: 'Overview' },
    { href: '/transactions', icon: ArrowLeftRight, label: 'Ledger' },
    { href: '/portfolio', icon: TrendingUp, label: 'Portfolio' },
    { href: '/chat', icon: MessageSquare, label: 'AI Analyst' },
  ]

  return (
    <div className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-20px)] overflow-x-auto flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-1.5 rounded-full bg-[#11141B]/90 backdrop-blur-xl border border-white/[0.12] shadow-2xl">
      {items.map((item) => {
        const Icon = item.icon
        const active = location.pathname === item.href
        return (
          <Link
            key={item.href}
            to={item.href}
            title={item.label}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              active
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{item.label}</span>
          </Link>
        )
      })}

      <span className="w-px h-4 bg-white/[0.1] mx-0.5" />

      <button
        type="button"
        onClick={onToggleTheme}
        title="Switch Theme"
        className="p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
      >
        {resolvedTheme === 'dark' ? (
          <Sun className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-emerald-400" />
        )}
      </button>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Scroll to top"
        className="p-2 rounded-full text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
      >
        <ArrowUp className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
