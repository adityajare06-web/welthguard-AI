import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { api } from '@services/api'

interface User {
  id: string
  email: string
  full_name: string
  phone?: string
  phone_verified: boolean
  email_verified: boolean
  kyc_status: string
  risk_profile: string
  currency: string
  language: string
  theme: string
  notifications_enabled: boolean
  role: string
  is_active: boolean
  last_login_at?: string
  created_at: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  isInitialized: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string, mfaToken?: string) => Promise<void>
  register: (data: RegisterData) => Promise<void>
  logout: () => Promise<void>
  demoLogin: () => Promise<void>
  refreshAccessToken: () => Promise<boolean>
  updateUser: (data: Partial<User>) => void
  setTokens: (accessToken: string, refreshToken: string) => void
}

interface RegisterData {
  email: string
  password: string
  full_name: string
  phone?: string
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const TOKEN_KEY = 'wg_access_token'
const REFRESH_TOKEN_KEY = 'wg_refresh_token'
const USER_KEY = 'wg_user'

function extractErrorMessage(error: any, fallback: string): string {
  if (error?.code === 'ECONNABORTED' || error?.message === 'Network Error') {
    return 'Server is waking up on free hosting (takes ~30s). Please tap again in a few seconds.'
  }
  const detail = error?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || String(d)).join(', ')
  }
  if (typeof detail === 'string' && detail.trim()) {
    return detail
  }
  return error?.response?.data?.error?.message || error?.message || fallback
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: false,
  })

  // Initialize auth from localStorage
  useEffect(() => {
    const initAuth = async () => {
      const accessToken = localStorage.getItem(TOKEN_KEY)
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
      const userStr = localStorage.getItem(USER_KEY)

      if (accessToken && refreshToken && userStr) {
        try {
          const user = JSON.parse(userStr)
          setState({
            user,
            accessToken,
            refreshToken,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
          })
        } catch {
          clearAuth()
        }
      } else {
        setState(prev => ({ ...prev, isInitialized: true }))
      }
    }

    initAuth()
  }, [])

  const clearAuth = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(REFRESH_TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: true,
    })
  }, [])

  const setTokens = useCallback((accessToken: string, refreshToken: string) => {
    localStorage.setItem(TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    setState(prev => ({
      ...prev,
      accessToken,
      refreshToken,
      isAuthenticated: true,
    }))
  }, [])

  const refreshAccessToken = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
    if (!refreshToken) return false

    try {
      const response = await api.post('/api/v1/auth/refresh', { refresh_token: refreshToken })
      const data = (response as any)?.data || response
      const { access_token, refresh_token: newRefreshToken } = data

      if (access_token) {
        setTokens(access_token, newRefreshToken || refreshToken)
        return true
      }
      return false
    } catch {
      return false
    }
  }, [setTokens])

  const login = useCallback(async (email: string, password: string, mfaToken?: string) => {
    setState(prev => ({ ...prev, isLoading: true }))

    try {
      const response = await api.post('/api/v1/auth/login', {
        email,
        password,
        mfa_token: mfaToken,
      })

      const data = (response as any)?.data || response
      const { access_token, refresh_token, user } = data

      localStorage.setItem(TOKEN_KEY, access_token)
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))

      setState({
        user,
        accessToken: access_token,
        refreshToken: refresh_token,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
      })
    } catch (error: any) {
      setState(prev => ({ ...prev, isLoading: false }))
      throw new Error(extractErrorMessage(error, 'Login failed'))
    }
  }, [])

  const register = useCallback(async (data: RegisterData) => {
    setState(prev => ({ ...prev, isLoading: true }))

    try {
      const response = await api.post('/api/v1/auth/register', data)
      const resData = (response as any)?.data || response
      const { access_token, refresh_token, user } = resData

      localStorage.setItem(TOKEN_KEY, access_token)
      localStorage.setItem(REFRESH_TOKEN_KEY, refresh_token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))

      setState({
        user,
        accessToken: access_token,
        refreshToken: refresh_token,
        isAuthenticated: true,
        isLoading: false,
        isInitialized: true,
      })
    } catch (error: any) {
      setState(prev => ({ ...prev, isLoading: false }))
      throw new Error(extractErrorMessage(error, 'Registration failed'))
    }
  }, [])

  const demoLogin = useCallback(async () => {
    setState(prev => ({ ...prev, isLoading: true }))

    const demoUser: User = {
      id: 'demo-user-123',
      email: 'aditya.jare06@gmail.com',
      full_name: 'Aditya Jare',
      phone_verified: true,
      email_verified: true,
      kyc_status: 'VERIFIED',
      risk_profile: 'MODERATE',
      currency: 'INR',
      language: 'en',
      theme: 'dark',
      notifications_enabled: true,
      role: 'USER',
      is_active: true,
      created_at: new Date().toISOString(),
    }

    const demoAccessToken = 'demo-access-token'
    const demoRefreshToken = 'demo-refresh-token'

    // Try backend registration/login first; fallback to local demo if backend is offline
    try {
      const response = await api.post('/api/v1/auth/login', {
        email: 'aditya.jare06@gmail.com',
        password: 'Password123!',
      })
      const data = (response as any)?.data || response
      if (data.access_token) {
        localStorage.setItem(TOKEN_KEY, data.access_token)
        localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token)
        localStorage.setItem(USER_KEY, JSON.stringify(data.user))
        setState({
          user: data.user,
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
          isAuthenticated: true,
          isLoading: false,
          isInitialized: true,
        })
        return
      }
    } catch {
      // If user doesn't exist on backend yet, auto register them
      try {
        const response = await api.post('/api/v1/auth/register', {
          email: 'aditya.jare06@gmail.com',
          password: 'Password123!',
          full_name: 'Aditya Jare',
        })
        const data = (response as any)?.data || response
        if (data.access_token) {
          localStorage.setItem(TOKEN_KEY, data.access_token)
          localStorage.setItem(REFRESH_TOKEN_KEY, data.refresh_token)
          localStorage.setItem(USER_KEY, JSON.stringify(data.user))
          setState({
            user: data.user,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            isAuthenticated: true,
            isLoading: false,
            isInitialized: true,
          })
          return
        }
      } catch {
        // Fallback to local demo mode so user is never blocked
      }
    }

    // Local demo fallback
    localStorage.setItem(TOKEN_KEY, demoAccessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, demoRefreshToken)
    localStorage.setItem(USER_KEY, JSON.stringify(demoUser))
    setState({
      user: demoUser,
      accessToken: demoAccessToken,
      refreshToken: demoRefreshToken,
      isAuthenticated: true,
      isLoading: false,
      isInitialized: true,
    })
  }, [])

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)

    try {
      if (refreshToken && refreshToken !== 'demo-refresh-token') {
        await api.post('/api/v1/auth/logout', { refresh_token: refreshToken })
      }
    } catch {
      // Ignore
    } finally {
      clearAuth()
    }
  }, [clearAuth])

  const updateUser = useCallback((data: Partial<User>) => {
    setState(prev => {
      if (!prev.user) return prev
      const updatedUser = { ...prev.user, ...data }
      localStorage.setItem(USER_KEY, JSON.stringify(updatedUser))
      return { ...prev, user: updatedUser }
    })
  }, [])

  return (
    <AuthContext.Provider value={{
      ...state,
      login,
      register,
      logout,
      demoLogin,
      refreshAccessToken,
      updateUser,
      setTokens,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
