import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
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
  annual_income?: number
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
  const queryClient = useQueryClient()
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
    queryClient.clear()
    setState({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
      isInitialized: true,
    })
  }, [queryClient])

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

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)

    try {
      if (refreshToken) {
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
