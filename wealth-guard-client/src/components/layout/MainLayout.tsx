import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { SidebarNav } from './SidebarNav'
import { TopBar } from './TopBar'
import { TopProgressBar } from '@components/common/TopProgressBar'
import { FloatingToolbar } from '@components/common/FloatingToolbar'
import { AmbientBackground } from '@components/common/AmbientBackground'
import { LegalFooter } from '@components/common/LegalFooter'
import { useAuth } from '@context/AuthContext'
import { useTheme } from '@context/ThemeContext'
import { api } from '@services/api'

export function MainLayout() {
  const { user, logout } = useAuth()
  const { theme, resolvedTheme, setTheme } = useTheme()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navigate = useNavigate()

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
    <div className="relative flex min-h-screen bg-[#0f1011] text-[#f5f5f7] font-sans elastic-scroll">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-white focus:text-black focus:text-xs focus:font-semibold"
      >
        Skip to main content
      </a>
      <AmbientBackground variant="app" />
      <TopProgressBar />
      <SidebarNav
        user={user}
        resolvedTheme={resolvedTheme}
        setTheme={setTheme}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <TopBar
          user={user}
          theme={theme}
          resolvedTheme={resolvedTheme}
          onThemeToggle={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          onGetNotifications={getNotifications}
          onLogout={handleLogout}
          onMenuClick={() => setMobileMenuOpen(true)}
        />
        <main id="main-content" className="flex-1 p-4 sm:p-6 lg:p-8 pb-12 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
        <div className="pb-16">
          <LegalFooter />
        </div>
      </div>
      <FloatingToolbar
        resolvedTheme={resolvedTheme}
        onToggleTheme={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
    </div>
  )
}
