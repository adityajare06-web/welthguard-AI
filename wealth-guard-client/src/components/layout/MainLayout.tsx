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
    <div className="boardui-shell relative flex min-h-screen font-sans elastic-scroll">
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
      />
      <div className="flex-1 flex flex-col lg:pl-[284px] min-w-0">
        <div className="w-full max-w-[1300px] mx-auto px-3 sm:px-6 pt-3 sm:pt-5 flex-1 flex flex-col">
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
