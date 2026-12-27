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
  ChevronRight,
  ChevronDown,
  Plus,
} from 'lucide-react'
import { getUserAvatar, onAvatarChange } from '@utils/avatar'
import { BrandLogo } from '@components/common/BrandLogo'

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
  '/dashboard': 'Finance',
  '/accounts': 'Accounts Hub',
  '/transactions': 'Transactions',
  '/portfolio': 'Portfolio',
  '/networth': 'Net Worth',
  '/investments': 'Investments & SIP',
  '/chat': 'AI Analyst',
  '/security': 'Security Vault',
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
    <header className="w-full space-y-2.5 pb-3 border-b border-white/[0.06] [.light_&]:border-neutral-200">
      {/* BoardUI Breadcrumb Trail */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 [.light_&]:text-neutral-500 px-0.5 min-w-0">
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 hover:text-white [.light_&]:hover:text-neutral-950 transition-colors">
          <BrandLogo size="xs" showWordmark={false} />
          <span>WealthGuard</span>
        </Link>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <span className="inline-flex items-center gap-1.5 truncate max-w-[140px]">
          <span className="w-4 h-4 rounded-full bg-white/10 [.light_&]:bg-neutral-200 text-[9px] font-semibold inline-flex items-center justify-center">
            {initials}
          </span>
          <span className="truncate">{user?.full_name?.split(' ')[0] || 'Client'}</span>
        </span>
        <ChevronRight className="w-3.5 h-3.5 opacity-60" />
        <span className="font-medium text-white [.light_&]:text-neutral-950">{pageTitle}</span>
      </div>

      {/* BoardUI Header Row (h1 + 36px Action Cluster) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden w-9 h-9 rounded-[10px] bg-[#1A1A1D] [.light_&]:bg-white text-zinc-200 [.light_&]:text-neutral-800 border border-white/[0.1] [.light_&]:border-neutral-200 flex items-center justify-center shadow-xs"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <h1 className="text-[20px] leading-[26px] font-medium tracking-tight text-white [.light_&]:text-neutral-950 px-0.5">
            {pageTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {/* Theme Toggle (36x36) */}
          <button
            type="button"
            onClick={onThemeToggle}
            className="w-9 h-9 rounded-[10px] bg-[#1A1A1D] [.light_&]:bg-white text-zinc-300 [.light_&]:text-neutral-700 hover:opacity-80 border border-white/[0.1] [.light_&]:border-neutral-200 flex items-center justify-center transition-opacity"
            title={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle theme"
          >
            {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notification Bell (36x36) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowNotifications(!showNotifications)
                setShowProfileMenu(false)
              }}
              className="w-9 h-9 rounded-[10px] bg-[#1A1A1D] [.light_&]:bg-white text-zinc-300 [.light_&]:text-neutral-700 hover:opacity-80 border border-white/[0.1] [.light_&]:border-neutral-200 flex items-center justify-center relative transition-opacity"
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
              <div className="absolute right-[-44px] sm:right-0 mt-2 w-[calc(100vw-24px)] max-w-[320px] bg-[#18181B] [.light_&]:bg-white rounded-2xl shadow-2xl border border-white/[0.1] [.light_&]:border-neutral-200 p-4 z-50">
                <div className="flex items-center justify-between pb-3 border-b border-white/[0.08] [.light_&]:border-neutral-200">
                  <h4 className="font-medium text-xs text-white [.light_&]:text-neutral-950 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-emerald-500" /> Security Activity
                  </h4>
                  <span className="text-[10px] font-mono text-zinc-400">AES-256-GCM</span>
                </div>
                <div className="pt-3 space-y-2">
                  <div className="p-2.5 bg-white/[0.04] [.light_&]:bg-neutral-100 rounded-xl">
                    <p className="text-xs font-medium text-zinc-200 [.light_&]:text-neutral-900">
                      Encryption Key Active
                    </p>
                    <p className="text-[11px] text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
                      Session envelope verified.
                    </p>
                  </div>
                  <div className="p-2.5 bg-white/[0.04] [.light_&]:bg-neutral-100 rounded-xl">
                    <p className="text-xs font-medium text-zinc-200 [.light_&]:text-neutral-900">
                      Authorized Browser
                    </p>
                    <p className="text-[11px] text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
                      Signed in as {user?.email || 'client'}.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Primary Blue CTA (BoardUI style) */}
          <Link
            to="/transactions"
            className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3.5 rounded-[10px] bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium shadow-xs transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Add transaction</span>
            <span className="sm:hidden">Add</span>
          </Link>

          {/* Profile Menu Pill */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setShowProfileMenu(!showProfileMenu)
                setShowNotifications(false)
              }}
              className="h-9 flex items-center gap-2 pl-1.5 pr-2.5 rounded-[10px] bg-[#1A1A1D] [.light_&]:bg-white border border-white/[0.1] [.light_&]:border-neutral-200 hover:opacity-90 transition-opacity"
              aria-label="Open profile menu"
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={user?.full_name || 'Profile'}
                  loading="lazy"
                  decoding="async"
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-60 bg-[#18181B] [.light_&]:bg-white rounded-2xl shadow-2xl border border-white/[0.1] [.light_&]:border-neutral-200 overflow-hidden z-50">
                <div className="p-3.5 border-b border-white/[0.08] [.light_&]:border-neutral-200 flex items-center gap-3">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={user?.full_name || 'Profile'}
                      loading="lazy"
                      decoding="async"
                      className="w-9 h-9 rounded-full object-cover shrink-0"
                    />
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {initials}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white [.light_&]:text-neutral-950 truncate">
                      {user?.full_name || 'WealthGuard Member'}
                    </p>
                    <p className="text-[11px] text-zinc-400 [.light_&]:text-neutral-500 truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>

                <div className="p-1.5 space-y-0.5 text-xs">
                  <Link
                    to="/settings"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 [.light_&]:text-neutral-800 hover:bg-white/[0.06] [.light_&]:hover:bg-neutral-100"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Profile &amp; Settings</span>
                  </Link>
                  <Link
                    to="/accounts"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 [.light_&]:text-neutral-800 hover:bg-white/[0.06] [.light_&]:hover:bg-neutral-100"
                  >
                    <Landmark className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Connected Accounts</span>
                  </Link>
                  <Link
                    to="/security"
                    onClick={() => setShowProfileMenu(false)}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-zinc-200 [.light_&]:text-neutral-800 hover:bg-white/[0.06] [.light_&]:hover:bg-neutral-100"
                  >
                    <Shield className="w-3.5 h-3.5 text-zinc-400" />
                    <span>Security &amp; MFA</span>
                  </Link>
                </div>

                <div className="p-1.5 border-t border-white/[0.08] [.light_&]:border-neutral-200">
                  <button
                    type="button"
                    onClick={() => {
                      setShowProfileMenu(false)
                      onLogout?.()
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-rose-400 hover:bg-rose-500/10 text-left"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
