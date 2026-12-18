import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, Lock, Menu } from 'lucide-react'

interface TopBarProps {
  user: any
  theme: any
  resolvedTheme: any
  onThemeToggle: () => void
  onGetNotifications?: () => Promise<number>
  onLogout?: () => Promise<void>
  onMenuClick?: () => void
}

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Overview',
  '/accounts': 'Accounts Hub',
  '/transactions': 'Transactions',
  '/portfolio': 'Portfolio',
  '/networth': 'Net Worth',
  '/investments': 'Investments',
  '/chat': 'AI Analyst',
  '/security': 'Security & Vault',
  '/settings': 'Settings',
}

export function TopBar({
  user,
  onGetNotifications,
  onMenuClick,
}: TopBarProps) {
  const [notifications, setNotifications] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const location = useLocation()

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace'

  useEffect(() => {
    onGetNotifications?.().then(count => setNotifications(count))
  }, [onGetNotifications])

  return (
    <header className="h-16 bg-[#050507]/85 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg bg-[#11141B] text-zinc-300 hover:text-white border border-white/[0.08]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <h1 className="text-sm font-semibold text-white tracking-tight">{pageTitle}</h1>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/[0.1] text-zinc-300 text-[11px] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
          Encrypted
        </span>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400 bg-[#0C0C0F] px-3 py-1.5 rounded-full border border-white/[0.08] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
          <span>NSE / BSE</span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-300">Live</span>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-lg bg-[#11141B] text-zinc-400 hover:text-zinc-100 hover:bg-[#171B24] transition-colors border border-white/[0.06] relative"
            title="Security Alerts"
          >
            <Bell className="w-4 h-4" />
            {notifications > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white rounded-full text-[10px] w-4 h-4 flex items-center justify-center font-semibold">
                {notifications}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#11141B] rounded-xl shadow-2xl border border-white/[0.08] p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.06]">
                <h4 className="font-medium text-xs text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" /> Security Activity
                </h4>
                <span className="text-[10px] font-mono text-zinc-500">AES-256-GCM</span>
              </div>
              <div className="pt-3 space-y-2">
                <div className="p-2.5 bg-[#0D1016] rounded-lg border border-white/[0.06]">
                  <p className="text-xs font-medium text-zinc-200">Encryption Key Active</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Session envelope verified.</p>
                </div>
                <div className="p-2.5 bg-[#0D1016] rounded-lg border border-white/[0.06]">
                  <p className="text-xs font-medium text-zinc-200">Authorized Browser</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Signed in as {user?.email || 'client'}.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
