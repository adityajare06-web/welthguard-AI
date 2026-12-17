import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { api } from '@services/api'
import { LoadingSpinner } from '@components/common/LoadingSpinner'

export function OAuthCallback() {
  const navigate = useNavigate()
  const { setTokens, updateUser } = useAuth()

  useEffect(() => {
    const finishOAuth = async () => {
      const hash = window.location.hash.replace(/^#/, '')
      const params = new URLSearchParams(hash)
      const accessToken = params.get('access_token')
      const refreshToken = params.get('refresh_token')

      if (!accessToken || !refreshToken) {
        navigate('/login?oauth_error=Missing+OAuth+tokens', { replace: true })
        return
      }

      setTokens(accessToken, refreshToken)
      try {
        const user = await api.get<any>('/api/v1/auth/me')
        if (user && user.email) {
          localStorage.setItem('wg_user', JSON.stringify(user))
          updateUser(user)
          window.location.replace('/dashboard')
          return
        }
      } catch {
        // Fallback if /me fails
      }
      navigate('/login?oauth_error=Could+not+load+profile+after+OAuth', { replace: true })
    }

    finishOAuth()
  }, [navigate, setTokens, updateUser])

  return <LoadingSpinner fullScreen />
}

export default OAuthCallback
