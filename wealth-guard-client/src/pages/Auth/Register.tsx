import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { OAuthButtons } from '@components/auth/OAuthButtons'
import { AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react'

export function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [ageAccepted, setAgeAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { register } = useAuth()
  const navigate = useNavigate()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ageAccepted) {
      setErrorMsg('Please confirm you are 18+ and accept the Terms & Privacy Policy.')
      return
    }
    if (password.length < 8) {
      setErrorMsg('Password must be at least 8 characters long.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      await register({
        email,
        password,
        full_name: name,
        phone: phone.trim() || undefined,
      })
      navigate('/dashboard')
    } catch (error: any) {
      setLoading(false)
      setErrorMsg(error.message || 'Unable to create account. Please try again.')
    }
  }

  return (
    <div className="w-full">
      <div className="mb-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9f9fa0] mb-2">
          NEW WORKSPACE
        </p>
        <h2 className="font-display-serif font-light text-3xl sm:text-4xl leading-[0.95] text-white">
          <em className="italic">Create</em> your account
        </h2>
        <p className="text-sm font-light text-[#9f9fa0] mt-2">
          Set up your encrypted portfolio and wealth workspace.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleRegister} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Full name
          </label>
          <input
            id="register-name"
            className="input"
            type="text"
            placeholder="Aditya Jare"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            minLength={2}
            required
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Email address
          </label>
          <input
            id="register-email"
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
          <label htmlFor="register-password" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              className="input pr-10"
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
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
          {password.length > 0 && (() => {
            const score =
              (password.length >= 8 ? 1 : 0) +
              (/[A-Z]/.test(password) && /[a-z]/.test(password) ? 1 : 0) +
              (/\d/.test(password) ? 1 : 0) +
              (/[^A-Za-z0-9]/.test(password) ? 1 : 0)
            const colors = ['bg-rose-500', 'bg-amber-500', 'bg-sky-500', 'bg-emerald-500']
            const labels = ['Too short', 'Fair', 'Good', 'Strong']
            const idx = Math.max(0, score - 1)
            return (
              <div className="mt-2 space-y-1">
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1 rounded-full transition-colors ${
                        i < score ? colors[idx] : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Strength: <span className="font-medium text-zinc-200">{labels[idx]}</span>
                  {password.length < 8 && ' · Need at least 8 characters'}
                </p>
              </div>
            )
          })()}
        </div>

        <div>
          <label htmlFor="register-phone" className="block text-xs font-medium text-zinc-300 mb-1.5">
            Phone number <span className="text-zinc-500 font-normal">(optional)</span>
          </label>
          <input
            id="register-phone"
            className="input"
            type="tel"
            placeholder="+91 98765 43210"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
          />
        </div>

        <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={ageAccepted}
            onChange={(e) => setAgeAccepted(e.target.checked)}
            className="mt-0.5 rounded border-white/25 bg-transparent"
            required
          />
          <span className="leading-relaxed">
            I confirm I am at least 18 years old and agree to the{' '}
            <Link to="/terms" className="text-white underline hover:text-zinc-200">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-white underline hover:text-zinc-200">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          className="btn-primary w-full py-2.5 mt-2"
          disabled={loading}
        >
          <span>{loading ? 'Creating account...' : 'Create account'}</span>
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/[0.08]" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-[#17181a] px-3 font-mono text-[10px] uppercase tracking-widest text-[#9f9fa0]">
            or
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <OAuthButtons disabled={loading} />
      </div>

      <p className="mt-6 text-center text-sm text-zinc-400">
        Already have an account?{' '}
        <Link to="/login" className="text-white hover:underline font-medium">
          Sign in
        </Link>
      </p>
    </div>
  )
}

export default Register
