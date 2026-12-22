import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { OAuthButtons } from '@components/auth/OAuthButtons'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'

export function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mfaToken, setMfaToken] = useState('')
  const [mfaVisible] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { login } = useAuth()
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

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-3xl font-medium tracking-tight text-white">Sign In to Vault</h2>
        <p className="text-white/40 text-sm">
          Enter your credentials to access your private wealth space.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <OAuthButtons disabled={loading} />

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-black px-4 text-xs font-medium text-white/40 uppercase tracking-widest">
            Or
          </span>
        </div>
      </div>

      <form onSubmit={handleLogin} className="space-y-4">
        <InputGroup
          id="login-email"
          label="Email"
          placeholder="name@company.com"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          required
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="login-password" className="block text-sm font-medium text-white">
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-white/40 hover:text-white transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              className="w-full bg-brand-gray border-none rounded-xl h-11 px-4 pr-11 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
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
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {mfaVisible && (
          <InputGroup
            id="login-mfa"
            label="Authenticator code"
            placeholder="000000"
            type="text"
            value={mfaToken}
            onChange={setMfaToken}
          />
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full h-14 bg-white text-black font-semibold rounded-xl hover:bg-white/90 active:scale-[0.98] transition-all mt-4 disabled:opacity-50"
        >
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p className="text-center text-sm text-white/40">
        New to WealthGuard?{' '}
        <Link to="/register" className="text-white hover:underline font-medium">
          Create account
        </Link>
      </p>
    </div>
  )
}

function InputGroup({
  id,
  label,
  placeholder,
  type = 'text',
  value,
  onChange,
  autoComplete,
  required = false,
}: {
  id: string
  label: string
  placeholder: string
  type?: string
  value: string
  onChange: (val: string) => void
  autoComplete?: string
  required?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-white">
        {label}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required={required}
        className="w-full bg-brand-gray border-none rounded-xl h-11 px-4 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
      />
    </div>
  )
}

export default Login
