import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { api } from '@services/api'

export function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }
    setLoading(true)
    setError('')
    try {
      await api.post('/auth/reset-password', { token, new_password: password })
      setSuccess(true)
      setTimeout(() => navigate('/login'), 2000)
    } catch (err: any) {
      setError(err.message || 'Failed to reset password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-700">
      <h2 className="text-2xl font-bold text-white mb-2">Set New Password</h2>
      <p className="text-gray-400 text-sm mb-6">Enter your new password below.</p>

      {success ? (
        <div className="p-4 bg-green-900/40 border border-green-500/50 rounded-lg text-green-300 text-sm text-center">
          Password reset successful! Redirecting to login...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-900/40 border border-red-500/50 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">Confirm New Password</label>
            <input
              type="password"
              required
              minLength={8}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Update Password'}
          </button>
          <div className="text-center pt-2">
            <Link to="/login" className="text-sm text-gray-400 hover:text-white">
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}

export default ResetPassword
