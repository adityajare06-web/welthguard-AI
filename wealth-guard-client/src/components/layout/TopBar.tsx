import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Bell,
  Lock,
  Menu,
  User as UserIcon,
  Landmark,
  Shield,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { getUserAvatar, onAvatarChange } from '@utils/avatar'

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
  '/settings': 'Profile & Settings',
}

export function TopBar({
  user,
  resolvedTheme,
  onThemeToggle,
  onGetNotifications,
  onLogout,
  onMenuClick,
}: TopBarProps) {
  const [notifications, setNotifications] = useState(0)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => getUserAvatar(user?.id))
  const profileRef = useRef<HTMLDivElement>(null)
  const location = useLocation()

  const pageTitle = ROUTE_TITLES[location.pathname] || 'Workspace'
  const initials = (user?.full_name || user?.email || 'U')
    .split(/\s+/)
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  useEffect(() => {
    setAvatarUrl(getUserAvatar(user?.id))
    return onAvatarChange(() => setAvatarUrl(getUserAvatar(user?.id)))
  }, [user?.id])

  useEffect(() => {
    onGetNotifications?.().then((count) => setNotifications(count))
  }, [onGetNotifications])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfileMenu(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="h-16 bg-[#0f1011]/75 backdrop-blur-[24px] border-b border-white/[0.08] flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-lg bg-[#0C0C0F] text-zinc-300 hover:text-white border border-white/[0.08]"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>
        <h1 className="font-display-serif text-xl font-light text-white tracking-tight">{pageTitle}</h1>
        <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/[0.08] border border-white/[0.15] text-[#f5f5f7] text-[10px] font-mono uppercase tracking-[0.12em]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00b3dd]" />
          Encrypted
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400 bg-[#0C0C0F] px-3 py-1.5 rounded-full border border-white/[0.08] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span>NSE / BSE</span>
          <span className="text-zinc-600">·</span>
          <span className="text-zinc-300">Live</span>
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications)
              setShowProfileMenu(false)
            }}
            className="p-2 rounded-full bg-[#0C0C0F] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors border border-white/[0.08] relative"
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
            <div className="absolute right-0 mt-2 w-72 sm:w-80 bg-[#0C0C0F] rounded-2xl shadow-2xl border border-white/[0.1] p-4 z-50">
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <h4 className="font-medium text-xs text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-400" /> Security Activity
                </h4>
                <span className="text-[10px] font-mono text-zinc-500">AES-256-GCM</span>
              </div>
              <div className="pt-3 space-y-2">
                <div className="p-2.5 bg-[#09090C] rounded-xl border border-white/[0.06]">
                  <p className="text-xs font-medium text-zinc-200">Encryption Key Active</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Session envelope verified.</p>
                </div>
                <div className="p-2.5 bg-[#09090C] rounded-xl border border-white/[0.06]">
                  <p className="text-xs font-medium text-zinc-200">Authorized Browser</p>
                  <p className="text-[11px] text-zinc-500 mt-0.5">Signed in as {user?.email || 'client'}.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => {
              setShowProfileMenu(!showProfileMenu)
              setShowNotifications(false)
            }}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-[#0C0C0F] border border-white/[0.1] hover:border-white/[0.2] transition-colors"
            aria-label="Open profile menu"
          >
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.full_name || 'Profile'}
                className="w-7 h-7 rounded-full object-cover border border-white/[0.15]"
              />
            ) : (
              <span className="w-7 h-7 rounded-full bg-white text-black font-mono text-[11px] font-semibold flex items-center justify-center">
                {initials}
              </span>
            )}
            <span className="hidden sm:inline text-xs font-medium text-zinc-200 max-w-[110px] truncate">
              {user?.full_name?.split(' ')[0] || 'Account'}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-64 bg-[#0C0C0F] rounded-2xl shadow-2xl border border-white/[0.1] overflow-hidden z-50">
              <div className="p-3.5 border-b border-white/[0.08] flex items-center gap-3">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={user?.full_name || 'Profile'}
                    className="w-9 h-9 rounded-full object-cover border border-white/[0.15] shrink-0"
                  />
                ) : (
                  <span className="w-9 h-9 rounded-full bg-white text-black font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">
                    {user?.full_name || 'WealthGuard Member'}
                  </p>
                  <p className="text-[11px] text-zinc-400 truncate">{user?.email}</p>
                </div>
              </div>

              <div className="p-1.5 space-y-0.5 text-xs">
                <Link
                  to="/settings"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Profile &amp; Settings</span>
                </Link>
                <Link
                  to="/accounts"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  <Landmark className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Connected Accounts</span>
                </Link>
                <Link
                  to="/security"
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/[0.06] transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 text-zinc-400" />
                  <span>Security &amp; MFA</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onThemeToggle()
                    setShowProfileMenu(false)
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 hover:bg-white/[0.06] transition-colors text-left"
                >
                  {resolvedTheme === 'dark' ? (
                    <Sun className="w-3.5 h-3.5 text-zinc-400" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-zinc-400" />
                  )}
                  <span>{resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                </button>
              </div>

              <div className="p-1.5 border-t border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setShowProfileMenu(false)
                    onLogout?.()
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 transition-colors text-left"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
