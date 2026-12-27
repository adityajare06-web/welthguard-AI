import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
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
  Search,
  Home,
  ChevronsUpDown,
  LifeBuoy,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react'
import { getUserAvatar, onAvatarChange } from '@utils/avatar'
import { BrandLogo } from '@components/common/BrandLogo'
import { useDebounce } from '@hooks/useDebounce'

interface SidebarNavProps {
  user: any
  resolvedTheme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  onLogout: () => Promise<void>
  mobileOpen?: boolean
  onMobileClose?: () => void
  collapsed?: boolean
  onToggleCollapse?: () => void
}

const ALL_NAV_ITEMS = [
  { label: 'Overview', icon: LayoutDashboard, href: '/dashboard', group: 'Finance' },
  { label: 'Accounts Hub', icon: Landmark, href: '/accounts', group: 'Finance' },
  { label: 'Transactions', icon: ArrowLeftRight, href: '/transactions', group: 'Finance' },
  { label: 'Portfolio', icon: TrendingUp, href: '/portfolio', group: 'Markets' },
  { label: 'Net Worth', icon: PieChart, href: '/networth', group: 'Markets' },
  { label: 'Investments & SIP', icon: Target, href: '/investments', group: 'Markets' },
  { label: 'AI Analyst', icon: MessageSquare, href: '/chat', group: 'Intelligence' },
  { label: 'Security Vault', icon: Shield, href: '/security', group: 'System' },
  { label: 'Settings', icon: SettingsIcon, href: '/settings', group: 'System' },
]

export function SidebarNav({
  user,
  resolvedTheme,
  mobileOpen = false,
  onMobileClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarNavProps) {
  const isCollapsed = collapsed && !mobileOpen
  const location = useLocation()
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 200)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => getUserAvatar(user?.id))

  useEffect(() => {
    setAvatarUrl(getUserAvatar(user?.id))
    return onAvatarChange(() => setAvatarUrl(getUserAvatar(user?.id)))
  }, [user?.id])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const initials = (user?.full_name || user?.email || 'U')
    .split(/\s+/)
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const topTabs = [
    { id: 'home', label: 'Home', href: '/dashboard', icon: Home },
    { id: 'chat', label: 'Chat', href: '/chat', icon: MessageSquare },
    { id: 'accounts', label: 'Accounts', href: '/accounts', icon: Landmark },
  ]
  const activeTopTab =
    location.pathname === '/chat'
      ? 'chat'
      : location.pathname === '/accounts'
      ? 'accounts'
      : 'home'

  const filteredItems = ALL_NAV_ITEMS.filter((i) =>
    i.label.toLowerCase().includes(debouncedQuery.toLowerCase())
  )

  const sidebarContent = (
    <aside
      className={`relative overflow-hidden h-full flex flex-col rounded-3xl bg-[#141418]/45 [.light_&]:bg-white/50 backdrop-blur-xl border border-white/[0.12] [.light_&]:border-white/80 p-2.5 shadow-xl [.light_&]:shadow-[0_4px_24px_rgba(0,0,0,0.06)] select-none transition-all duration-300 ${
        isCollapsed ? 'w-[72px]' : 'w-[260px]'
      }`}
    >
      {/* Subtle Background Artwork Layer Inside Sidebar */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden rounded-3xl" aria-hidden="true">
        <img
          src={resolvedTheme === 'dark' ? '/images/modules-bg.webp' : '/images/ecosystem-bg.webp'}
          alt=""
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover object-left transition-opacity duration-300 ${
            resolvedTheme === 'dark' ? 'opacity-50' : 'opacity-35'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'linear-gradient(180deg, rgba(16,16,22,0.52) 0%, rgba(12,12,16,0.70) 100%)'
                : 'linear-gradient(180deg, rgba(255,255,255,0.52) 0%, rgba(245,245,248,0.70) 100%)',
          }}
        />
      </div>

      {/* Top Row: Segmented Tabs + Minimize/Maximize Button */}
      <div className={`relative z-10 flex items-center gap-1.5 ${isCollapsed ? 'justify-center' : ''}`}>
        {!isCollapsed && (
          <div className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-2xl bg-black/30 [.light_&]:bg-neutral-200/70">
            {topTabs.map((t) => {
              const Icon = t.icon
              const active = activeTopTab === t.id
              return (
                <Link
                  key={t.id}
                  to={t.href}
                  onClick={onMobileClose}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-xl text-xs font-medium transition-all ${
                    active
                      ? 'bg-[#262629] [.light_&]:bg-white text-white [.light_&]:text-neutral-950 shadow-sm'
                      : 'text-zinc-400 [.light_&]:text-neutral-500 hover:text-zinc-200 [.light_&]:hover:text-neutral-800'
                  }`}
                  title={t.label}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  {active && <span className="truncate">{t.label}</span>}
                </Link>
              )
            })}
          </div>
        )}

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar (Full-screen view)'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Minimize sidebar'}
            className="hidden lg:flex w-8 h-8 rounded-xl bg-black/30 [.light_&]:bg-black/[0.06] border border-white/[0.08] [.light_&]:border-black/[0.08] text-zinc-300 [.light_&]:text-neutral-700 hover:text-white [.light_&]:hover:text-neutral-950 hover:bg-white/[0.08] items-center justify-center shrink-0 transition-colors"
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Account Row */}
      <div className={`relative z-10 flex items-center px-2 py-2.5 mt-1 ${isCollapsed ? 'justify-center px-0' : 'justify-between'}`}>
        <Link
          to="/settings"
          onClick={onMobileClose}
          title={user?.full_name || 'WealthGuard'}
          className={`flex items-center gap-2.5 min-w-0 hover:opacity-85 transition-opacity ${isCollapsed ? '' : 'flex-1'}`}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={user?.full_name || 'User'}
              loading="lazy"
              decoding="async"
              className="w-7 h-7 rounded-full object-cover border border-white/15 shrink-0"
            />
          ) : (
            <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-[11px] font-semibold flex items-center justify-center shrink-0">
              {initials}
            </span>
          )}
          {!isCollapsed && (
            <>
              <span className="text-sm font-medium text-zinc-100 [.light_&]:text-neutral-950 truncate">
                {user?.full_name || 'WealthGuard'}
              </span>
              <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            </>
          )}
        </Link>

        {onMobileClose && (
          <button
            type="button"
            onClick={onMobileClose}
            className="lg:hidden p-1.5 rounded-lg text-zinc-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Search Pill (⌘K) */}
      <button
        type="button"
        onClick={() => setSearchOpen(true)}
        title="Quick Search (⌘K)"
        className={`relative z-10 w-full flex items-center rounded-xl bg-black/25 [.light_&]:bg-white/75 border border-white/[0.08] [.light_&]:border-neutral-200 text-xs text-zinc-300 [.light_&]:text-neutral-600 hover:text-white [.light_&]:hover:text-neutral-900 transition-colors mb-3 ${
          isCollapsed ? 'justify-center py-2 px-0' : 'justify-between px-3 py-2'
        }`}
      >
        <span className="flex items-center gap-2">
          <Search className="w-3.5 h-3.5" />
          {!isCollapsed && <span>Quick Search</span>}
        </span>
        {!isCollapsed && (
          <kbd className="px-1.5 py-0.5 rounded bg-white/[0.08] [.light_&]:bg-neutral-100 text-[10px] font-mono">
            ⌘K
          </kbd>
        )}
      </button>

      {/* Main Nav Links */}
      <nav className="relative z-10 flex-1 overflow-y-auto space-y-1 pr-0.5" aria-label="Workspace navigation">
        {ALL_NAV_ITEMS.slice(0, 7).map((item) => {
          const Icon = item.icon
          const isActive = location.pathname === item.href
          return (
            <Link
              key={item.href}
              to={item.href}
              onClick={onMobileClose}
              title={item.label}
              className={`flex items-center rounded-xl text-[13px] font-medium transition-colors ${
                isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
              } ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-zinc-300 [.light_&]:text-neutral-700 hover:bg-white/[0.08] [.light_&]:hover:bg-black/[0.06] hover:text-white [.light_&]:hover:text-neutral-950'
              }`}
            >
              <Icon className="w-[18px] h-[18px] shrink-0 stroke-[1.6]" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Bottom Utility Links & Workspace Card */}
      <div className="relative z-10 pt-3 mt-2 border-t border-white/[0.08] [.light_&]:border-neutral-200/80 space-y-1">
        <Link
          to="/security"
          onClick={onMobileClose}
          title="Security Vault"
          className={`flex items-center rounded-xl text-[13px] font-medium transition-colors ${
            isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
          } ${
            location.pathname === '/security'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-300 [.light_&]:text-neutral-700 hover:bg-white/[0.08] [.light_&]:hover:bg-black/[0.06]'
          }`}
        >
          <Shield className="w-[18px] h-[18px] shrink-0 stroke-[1.6]" />
          {!isCollapsed && <span>Security Vault</span>}
        </Link>
        <Link
          to="/privacy"
          onClick={onMobileClose}
          title="Privacy & Support"
          className={`flex items-center rounded-xl text-[13px] font-medium text-zinc-300 [.light_&]:text-neutral-700 hover:bg-white/[0.08] [.light_&]:hover:bg-black/[0.06] transition-colors ${
            isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
          }`}
        >
          <LifeBuoy className="w-[18px] h-[18px] shrink-0 stroke-[1.6]" />
          {!isCollapsed && <span>Privacy &amp; Support</span>}
        </Link>
        <Link
          to="/settings"
          onClick={onMobileClose}
          title="Settings"
          className={`flex items-center rounded-xl text-[13px] font-medium transition-colors ${
            isCollapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-3 py-2'
          } ${
            location.pathname === '/settings'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-300 [.light_&]:text-neutral-700 hover:bg-white/[0.08] [.light_&]:hover:bg-black/[0.06]'
          }`}
        >
          <SettingsIcon className="w-[18px] h-[18px] shrink-0 stroke-[1.6]" />
          {!isCollapsed && <span>Settings</span>}
        </Link>

        <Link
          to="/settings"
          onClick={onMobileClose}
          title="WealthGuard OS"
          className={`mt-2 flex items-center rounded-2xl bg-black/30 [.light_&]:bg-white/75 border border-white/[0.08] [.light_&]:border-neutral-200 hover:opacity-90 transition-opacity ${
            isCollapsed ? 'justify-center p-1.5' : 'justify-between gap-2.5 p-2.5'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo size="sm" showWordmark={false} />
            {!isCollapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white [.light_&]:text-neutral-950 truncate">
                  WealthGuard OS
                </p>
                <p className="text-[11px] text-zinc-400 [.light_&]:text-neutral-500 truncate">
                  {user?.email || 'vault@wealthguard.ai'}
                </p>
              </div>
            )}
          </div>
          {!isCollapsed && <ChevronsUpDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />}
        </Link>
      </div>
    </aside>
  )

  return (
    <>
      {/* Desktop Floating Sidebar (inset 12px) */}
      <div className="hidden lg:block fixed left-3 top-3 bottom-3 z-40">
        {sidebarContent}
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex p-3">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onMobileClose}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Quick Search Modal (⌘K) */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-24 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#18181B] [.light_&]:bg-white border border-white/[0.1] [.light_&]:border-neutral-200 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.08] [.light_&]:border-neutral-200">
              <Search className="w-4 h-4 text-zinc-400" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to any page..."
                className="flex-1 bg-transparent text-sm text-white [.light_&]:text-neutral-950 placeholder-zinc-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-zinc-400 hover:text-white [.light_&]:hover:text-neutral-900"
              >
                ESC
              </button>
            </div>
            <div className="p-2 max-h-72 overflow-y-auto space-y-0.5">
              {filteredItems.map((item) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      navigate(item.href)
                      setSearchOpen(false)
                      setQuery('')
                    }}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm text-zinc-200 [.light_&]:text-neutral-800 hover:bg-blue-600 hover:text-white transition-colors text-left"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                    <span className="text-[11px] opacity-60">{item.group}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
