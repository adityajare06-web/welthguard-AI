import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '@services/api'

export function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await api.post('/api/v1/auth/forgot-password', { email })
      setSubmitted(true)
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="bg-[#121620] rounded-3xl shadow-2xl shadow-black/60 p-8 border border-slate-800/80 backdrop-blur-2xl">
      <h2 className="text-2xl font-black text-white mb-2">Reset Password</h2>
      <p className="text-slate-400 text-sm mb-6 font-medium">
        Enter your email address and we'll send you a password reset link.
      </p>

      {submitted ? (
        <div className="text-center py-4 space-y-4">
          <div className="p-4 rounded-xl rounded-ltr-none border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-sm">
            If an account exists with {email}, a password reset link has been sent.
          </div>
          <Link to="/login" className="inline-block text-sky-400 hover:underline text-sm font-semibold">
            Back to Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl rounded-ltr-none border border-rose-500/40 bg-rose-500/10 text-rose-300 text-sm">
              {error}
            </div>
          )}
          <div>
            <label className="text-xs text-slate-400 block mb-1 font-medium">Email Address</label>
            <input
              type="email"
              required
              className="input w-full rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-sky-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
          <div className="text-center pt-2">
            <Link to="/login" className="text-sm text-slate-400 hover:text-sky-400">
              Back to Sign In
            </Link>
          </div>
        </form>
      )}
    </div>
  )
}

export default ForgotPassword
