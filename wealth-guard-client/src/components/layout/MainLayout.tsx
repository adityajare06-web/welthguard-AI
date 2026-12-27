import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { SidebarNav } from './SidebarNav'
import { TopBar } from './TopBar'
import { TopProgressBar } from '@components/common/TopProgressBar'
import { FloatingToolbar } from '@components/common/FloatingToolbar'
import { LegalFooter } from '@components/common/LegalFooter'
import { useAuth } from '@context/AuthContext'
import { useTheme } from '@context/ThemeContext'
import { api } from '@services/api'

export function MainLayout() {
  const { user, logout } = useAuth()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('wg_sidebar_collapsed') === 'true'
    } catch {
      return false
    }
  })
  const navigate = useNavigate()

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem('wg_sidebar_collapsed', String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  const handleLogout = async () => {
    setMobileMenuOpen(false)
    await logout()
    navigate('/login')
  }

  const getNotifications = async () => {
    try {
      const resp = await api.get('/api/v1/security/alerts')
      return (resp as any).length || 0
    } catch {
      return 0
    }
  }

  return (
    <div className="boardui-shell relative flex min-h-screen font-sans elastic-scroll">
      {/* Ambient Main UI Background Artwork */}
      <div className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
        <img
          src={resolvedTheme === 'dark' ? '/images/modules-bg.webp' : '/images/ecosystem-bg.webp'}
          alt=""
          loading="lazy"
          decoding="async"
          className={`w-full h-full object-cover object-center transition-opacity duration-300 ${
            resolvedTheme === 'dark' ? 'opacity-60' : 'opacity-35'
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              resolvedTheme === 'dark'
                ? 'radial-gradient(ellipse 85% 75% at 55% 20%, rgba(18,18,20,0.45) 0%, rgba(12,12,14,0.88) 100%)'
                : 'radial-gradient(ellipse 85% 75% at 55% 20%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.90) 100%)',
          }}
        />
      </div>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-blue-600 focus:text-white focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      <TopProgressBar />
      <SidebarNav
        user={user}
        resolvedTheme={resolvedTheme}
        setTheme={setTheme}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebar}
      />
      <div
        className={`relative z-10 flex-1 flex flex-col min-w-0 transition-[padding] duration-300 ${
          sidebarCollapsed ? 'lg:pl-[96px]' : 'lg:pl-[284px]'
        }`}
      >
        <div
          className={`w-full mx-auto pt-3 sm:pt-5 flex-1 flex flex-col transition-all duration-300 ${
            sidebarCollapsed ? 'max-w-none px-4 sm:px-6' : 'max-w-[1300px] px-3 sm:px-6'
          }`}
        >
          <TopBar
            user={user}
            theme={theme}
            resolvedTheme={resolvedTheme}
            onThemeToggle={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            onGetNotifications={getNotifications}
            onLogout={handleLogout}
            onMenuClick={() => setMobileMenuOpen(true)}
          />
          <main id="main-content" className="flex-1 py-4 pb-12">
            <Outlet />
          </main>
          <div className="pb-16">
            <LegalFooter />
          </div>
        </div>
      </div>
      <FloatingToolbar
        resolvedTheme={resolvedTheme}
        onToggleTheme={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
    </div>
  )
}
