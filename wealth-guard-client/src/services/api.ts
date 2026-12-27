import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1'
    ? 'https://wealthguard-api-z3g3.onrender.com'
    : '')

class ApiService {
  private client: AxiosInstance
  private refreshPromise: Promise<string> | null = null

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: false,
      timeout: 65000,
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      (config: InternalAxiosRequestConfig) => {
        const accessToken = localStorage.getItem('wg_access_token')
        if (accessToken && config.headers) {
          config.headers.Authorization = `Bearer ${accessToken}`
        }
        if (config.data instanceof FormData && config.headers) {
          delete config.headers['Content-Type']
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true
          try {
            const newAccessToken = await this.refreshAccessToken()
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
            }
            return this.client(originalRequest)
          } catch {
            this.handleAuthFailure()
            return Promise.reject(error)
          }
        }
        return Promise.reject(error)
      }
    )
  }

  private async refreshAccessToken(): Promise<string> {
    if (this.refreshPromise) {
      return this.refreshPromise
    }

    this.refreshPromise = (async () => {
      const refreshToken = localStorage.getItem('wg_refresh_token')
      if (!refreshToken || refreshToken === 'demo-refresh-token') {
        throw new Error('No refresh token')
      }

      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
        refresh_token: refreshToken,
      })

      const { access_token, refresh_token: newRefreshToken } = response.data

      localStorage.setItem('wg_access_token', access_token)
      localStorage.setItem('wg_refresh_token', newRefreshToken)

      return access_token
    })()

    try {
      const token = await this.refreshPromise
      return token
    } finally {
      this.refreshPromise = null
    }
  }

  private handleAuthFailure() {
    localStorage.removeItem('wg_access_token')
    localStorage.removeItem('wg_refresh_token')
    localStorage.removeItem('wg_user')

    const publicPaths = [
      '/',
      '/home',
      '/login',
      '/register',
      '/forgot-password',
      '/reset-password',
      '/privacy',
      '/terms',
      '/cookies',
      '/refund-policy',
      '/licenses',
    ]
    if (!publicPaths.includes(window.location.pathname)) {
      window.location.href = '/login'
    }
  }

  // Generic HTTP methods
  async get<T>(url: string, params?: Record<string, any>): Promise<T> {
    try {
      const response = await this.client.get<T>(url, { params })
      return response.data
    } catch {
      return [] as unknown as T
    }
  }

  async post<T>(url: string, data?: any): Promise<T> {
    const response = await this.client.post<T>(url, data)
    return response.data
  }

  async put<T>(url: string, data?: any): Promise<T> {
    const response = await this.client.put<T>(url, data)
    return response.data
  }

  async patch<T>(url: string, data?: any): Promise<T> {
    const response = await this.client.patch<T>(url, data)
    return response.data
  }

  async delete<T>(url: string): Promise<T> {
    const response = await this.client.delete<T>(url)
    return response.data
  }

  // Domain API methods for Pages
  async getTransactions(params?: any) {
    const res = await this.get<any>('/api/v1/transactions', params)
    return Array.isArray(res) ? res : (res?.items ?? [])
  }
  async getTransactionsPaginated(params?: any) {
    const res = await this.get<any>('/api/v1/transactions', params)
    if (Array.isArray(res)) {
      return { items: res, total: res.length, page: 1, page_size: res.length || 25, total_pages: 1 }
    }
    return {
      items: res?.items ?? [],
      total: Number(res?.total ?? 0),
      page: Number(res?.page ?? 1),
      page_size: Number(res?.page_size ?? 25),
      total_pages: Number(res?.total_pages ?? 1),
    }
  }
  async createTransaction(data: any) { return this.post<any>('/api/v1/transactions', data) }
  async deleteTransaction(id: string) { return this.delete<any>(`/api/v1/transactions/${id}`) }
  async deleteAllTransactions() { return this.delete<any>('/api/v1/transactions/all') }

  async getAccounts(params?: any) {
    const res = await this.get<any>('/api/v1/accounts', params)
    return Array.isArray(res) ? res : (res?.items ?? [])
  }
  async createAccount(data: any) { return this.post<any>('/api/v1/accounts', data) }

  async getPortfolios() {
    const res = await this.get<any>('/api/v1/portfolios')
    return Array.isArray(res) ? res : (res?.items ?? [])
  }
  async getPortfolio(id: string) { return this.get<any>(`/api/v1/portfolios/${id}`) }
  async getPortfolioAllocation() { return this.get<any>('/api/v1/portfolios/allocation') }
  async syncPortfolioPrices() { return this.post<any>('/api/v1/portfolios/sync-prices') }
  async createPortfolio(data: any) { return this.post<any>('/api/v1/portfolios', data) }
  async addHolding(portfolioId: string, data: any) { return this.post<any>(`/api/v1/portfolios/${portfolioId}/holdings`, data) }
  async deleteHolding(portfolioId: string, holdingId: string) { return this.delete<any>(`/api/v1/portfolios/${portfolioId}/holdings/${holdingId}`) }

  async getNetWorth() { return this.get<any>('/api/v1/networth/breakdown') }
  async getNetWorthBreakdown() { return this.get<any>('/api/v1/networth/breakdown') }
  async getProperties() { return this.get<any>('/api/v1/networth/properties') }
  async createProperty(data: any) { return this.post<any>('/api/v1/networth/properties', data) }
  async deleteProperty(id: string) { return this.delete<any>(`/api/v1/networth/properties/${id}`) }

  async getCryptoWallets() { return this.get<any>('/api/v1/networth/crypto-wallets') }
  async createCryptoWallet(data: any) { return this.post<any>('/api/v1/networth/crypto-wallets', data) }
  async deleteCryptoWallet(id: string) { return this.delete<any>(`/api/v1/networth/crypto-wallets/${id}`) }

  async getDebts() { return this.get<any>('/api/v1/networth/debts') }
  async createDebt(data: any) { return this.post<any>('/api/v1/networth/debts', data) }
  async deleteDebt(id: string) { return this.delete<any>(`/api/v1/networth/debts/${id}`) }

  async getSecurityStatus() { return this.get<any>('/api/v1/security/status') }
  async getAuditLogs() { return this.get<any>('/api/v1/security/audit-logs') }
  async getSecurityAlerts() {
    const res = await this.get<any>('/api/v1/security/alerts')
    return Array.isArray(res) ? res : (res?.items ?? [])
  }
  async getTrustedDevices() { return this.get<any>('/api/v1/security/devices') }
  async revokeTrustedDevice(deviceId: string) { return this.post<any>(`/api/v1/security/devices/${deviceId}/revoke`) }

  async getFDRecommendations() { return this.get<any>('/api/v1/investments/fd/recommendations') }
  async getSIPRecommendations() { return this.get<any>('/api/v1/investments/sip/recommendations') }
  async getStockRecommendations() { return this.get<any>('/api/v1/investments/stocks/recommendations') }
  async getMarketAnalysis() { return this.get<any>('/api/v1/investments/market/analysis') }
  async getInvestmentGoals() { return this.get<any>('/api/v1/investments/goals') }
  async createInvestmentGoal(data: any) { return this.post<any>('/api/v1/investments/goals', data) }

  async getChatSessions() {
    const res = await this.get<any>('/api/v1/chat/sessions')
    return Array.isArray(res) ? res : (res?.sessions ?? [])
  }
  async getChatSession(id: string) { return this.get<any>(`/api/v1/chat/sessions/${id}`) }
  async createChatSession(title?: string) { return this.post<any>('/api/v1/chat/sessions', { title }) }
  async sendChatMessage(sessionId: string, content: string) { return this.post<any>(`/api/v1/chat/sessions/${sessionId}/messages`, { content }) }
  async uploadChatScreenshot(sessionId: string, file: File, prompt?: string) {
    const formData = new FormData()
    formData.append('file', file)
    if (prompt) formData.append('prompt', prompt)
    const response = await this.client.post<any>(
      `/api/v1/chat/sessions/${sessionId}/import-screenshot`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 45000 }
    )
    return response.data
  }

  async requestDataExport(data: any) { return this.post<any>('/api/v1/security/export', data) }
  async requestDataDeletion(reason: string) { return this.post<any>('/api/v1/security/delete-account', { reason }) }

  async deleteAccount(id: string) { return this.delete<any>(`/api/v1/accounts/${id}`) }
  async syncCryptoAccount(id: string, data: any = {}) { return this.post<any>(`/api/v1/accounts/${id}/sync-crypto`, data) }
  async importAccountStatement(id: string, raw_text: string) {
    return this.post<any>(`/api/v1/accounts/${id}/import-statement`, { raw_text })
  }
  async importAccountPdf(id: string, file: File, password?: string) {
    const formData = new FormData()
    formData.append('file', file)
    if (password?.trim()) formData.append('password', password.trim())
    const response = await this.client.post<any>(
      `/api/v1/accounts/${id}/import-pdf`,
      formData,
      { timeout: 65000 }
    )
    return response.data
  }
  async triggerAccountRecurring(id: string, data: any = {}) {
    return this.post<any>(`/api/v1/accounts/${id}/run-recurring`, data)
  }
  async syncAngelOne(id: string, data: { api_key: string; client_code: string; pin: string; totp: string }) {
    return this.post<any>(`/api/v1/accounts/${id}/sync-angelone`, data)
  }
  async syncBrokerToken(id: string, data: { broker: 'dhan' | 'upstox'; access_token: string }) {
    return this.post<any>(`/api/v1/accounts/${id}/sync-broker-token`, data)
  }
  async updateProfile(data: any) {
    return this.put<any>('/api/v1/auth/me', data)
  }
}

export const api = new ApiService()
