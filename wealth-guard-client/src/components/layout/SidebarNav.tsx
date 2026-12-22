import { Link, useLocation } from 'react-router-dom'
import { BrandLogo } from '@components/common/BrandLogo'
import {
  LayoutDashboard,
  ArrowLeftRight,
  TrendingUp,
  PieChart,
  Target,
  Shield,
  MessageSquare,
  Settings as SettingsIcon,
  Landmark,
  Sun,
  Moon,
  LogOut,
  X,
} from 'lucide-react'

interface SidebarNavProps {
  user: any
  resolvedTheme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  onLogout: () => Promise<void>
  mobileOpen?: boolean
  onMobileClose?: () => void
}

export function SidebarNav({
  user,
  resolvedTheme,
  setTheme,
  onLogout,
  mobileOpen = false,
  onMobileClose,
}: SidebarNavProps) {
  const location = useLocation()

  const navGroups = [
    {
      label: 'Overview',
      items: [
        { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
        { label: 'Accounts', icon: Landmark, href: '/accounts' },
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

  const sidebarContent = (
    <aside className="w-64 bg-[#090a0b] text-[#f5f5f7] h-full flex flex-col border-r border-white/[0.08] select-none">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06]">
        <Link to="/dashboard" onClick={onMobileClose}>
          <BrandLogo size="sm" badge="OS" />
        </Link>
        {onMobileClose && (
          <button
            type="button"
            onClick={onMobileClose}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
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
                    onClick={onMobileClose}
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

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:block fixed left-0 top-0 h-screen z-50">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  )
}
