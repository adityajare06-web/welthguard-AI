import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { OAuthButtons } from '@components/auth/OAuthButtons'
import { AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaToken, setMfaToken] = useState('')
  const [mfaVisible] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { login, demoLogin } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error')
    if (oauthErr) setErrorMsg(oauthErr)
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErrorMsg('')
    try {
      await login(email, password, mfaToken || undefined)
      navigate('/dashboard')
    } catch (error: any) {
      setLoading(false)
      setErrorMsg(error.message || 'Unable to sign in. Please verify your credentials.')
    }
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    setErrorMsg('')
    try {
      await demoLogin()
      navigate('/dashboard')
    } catch {
      setLoading(false)
      setErrorMsg('Demo workspace sign-in failed.')
    }
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <h2 className="text-2xl font-semibold tracking-tight text-white">Sign in to your account</h2>
        <p className="text-sm text-zinc-400 mt-1.5">
          Enter your credentials to access your private wealth vault.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Email address
          </label>
          <input
            id="login-email"
            className="input"
            type="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-zinc-300">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              className="input pr-10"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mfaVisible && (
          <div>
            <label htmlFor="login-mfa" className="block text-xs font-medium text-zinc-300 mb-1.5">
              Authenticator code
            </label>
            <input
              id="login-mfa"
              className="input font-mono tracking-widest"
              type="text"
              inputMode="numeric"
              placeholder="000000"
              value={mfaToken}
              onChange={(e) => setMfaToken(e.target.value)}
            />
          </div>
        )}

        <button
          type="submit"
          className="btn-primary w-full py-2.5 mt-2"
          disabled={loading}
        >
          <span>{loading ? 'Signing in...' : 'Sign in'}</span>
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/[0.08]" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-[#0A0C10] px-3 text-zinc-500">or</span>
        </div>
      </div>

      <div className="space-y-2.5">
        <OAuthButtons disabled={loading} />
        <button
          onClick={handleDemoLogin}
          type="button"
          disabled={loading}
          className="btn-outline w-full py-2.5 text-xs"
        >
          Explore Demo Workspace
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-zinc-400">
        Don&apos;t have an account?{' '}
        <Link to="/register" className="text-white hover:underline font-medium">
          Create account
        </Link>
      </p>
    </div>
  )
}

export default Login
