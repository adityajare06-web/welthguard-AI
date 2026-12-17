import { Link, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  PieChart,
  Target,
  Shield,
  MessageSquare,
  Settings as SettingsIcon,
  Sun,
  Moon,
  LogOut,
} from 'lucide-react'

interface SidebarNavProps {
  user: any
  resolvedTheme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  onLogout: () => Promise<void>
}

export function SidebarNav({ user, resolvedTheme, setTheme, onLogout }: SidebarNavProps) {
  const location = useLocation()

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { label: 'Transactions', icon: ArrowLeftRight, href: '/transactions' },
        { label: 'Net Worth', icon: PieChart, href: '/networth' },
      ],
    },
    {
      label: 'Wealth & Markets',
      items: [
        { label: 'Portfolio', icon: TrendingUp, href: '/portfolio' },
        { label: 'Investments', icon: Target, href: '/investments' },
        { label: 'AI Analyst', icon: MessageSquare, href: '/chat' },
      ],
    },
    {
      label: 'Vault',
      items: [
        { label: 'Security', icon: Shield, href: '/security' },
        { label: 'Settings', icon: SettingsIcon, href: '/settings' },
      ],
    },
  ]

  return (
    <aside className="w-64 bg-[#0D1016] text-zinc-100 h-screen flex flex-col border-r border-white/[0.06] fixed left-0 top-0 z-50 select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06]">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-zinc-100 text-zinc-950 flex items-center justify-center">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 2L4 6v6c0 5.5 3.4 10.6 8 12 4.6-1.4 8-6.5 8-12V6l-8-4z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-semibold text-sm tracking-tight text-white">WealthGuard</span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">OS</span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[11px] font-medium text-zinc-500 uppercase tracking-wider mb-1.5">
              {group.label}
            </p>
            <nav className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const isActive = location.pathname === item.href
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`
                      flex items-center rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-150 relative
                      ${isActive
                        ? 'bg-white/[0.07] text-white'
                        : 'text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200'}
                    `}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-emerald-400 rounded-r" />
                    )}
                    <Icon
                      className={`mr-2.5 h-4 w-4 flex-shrink-0 ${
                        isActive ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                )
              })}
            </nav>
          </div>
        ))}
      </div>

      {/* Footer User & Actions */}
      <div className="p-3 border-t border-white/[0.06] space-y-2">
        <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg bg-[#11141B] border border-white/[0.06]">
          <div className="w-7 h-7 rounded-md bg-zinc-800 border border-white/[0.08] flex items-center justify-center text-zinc-200 font-medium text-xs shrink-0">
            {user?.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-zinc-100 truncate">
              {user?.full_name || 'Private Client'}
            </p>
            <p className="text-[11px] text-zinc-500 truncate font-mono">
              {user?.email || 'vault@wealthguard.ai'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] border border-white/[0.06] transition-colors"
            title="Toggle appearance"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="w-3.5 h-3.5" />
            ) : (
              <Moon className="w-3.5 h-3.5" />
            )}
            <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 border border-white/[0.06] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </aside>
  )
}
