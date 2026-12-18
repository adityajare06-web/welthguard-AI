import { useState } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { SidebarNav } from './SidebarNav'
import { TopBar } from './TopBar'
import { TopProgressBar } from '@components/common/TopProgressBar'
import { FloatingToolbar } from '@components/common/FloatingToolbar'
import { AmbientBackground } from '@components/common/AmbientBackground'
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
    <div className="relative flex min-h-screen text-zinc-100 font-sans elastic-scroll">
      <AmbientBackground />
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
      <FloatingToolbar
        resolvedTheme={resolvedTheme}
        onToggleTheme={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
      />
    </div>
  )
}
