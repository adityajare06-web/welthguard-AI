import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { OAuthButtons } from '@components/auth/OAuthButtons'
import { AlertCircle, Eye, EyeOff, ArrowRight } from 'lucide-react'

export function Register() {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()
    if (fullName.length < 2) {
      setErrorMsg('Please enter your first and last name.')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      await register({
        email,
        password,
        full_name: fullName,
      })
      navigate('/dashboard')
    } catch (error: any) {
      setLoading(false)
      setErrorMsg(error.message || 'Unable to create account. Please try again.')
    }
  }

  return (
    <div className="w-full space-y-5">
      <div className="space-y-1.5">
        <span className="inline-block text-[11px] font-semibold tracking-[0.18em] uppercase text-[#5df0a8]">
          Start Free Right Now
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f3f6ff]">
          Create your vault
        </h2>
        <p className="text-[#9aa6c4] text-sm">
          Input your details to launch your encrypted wealth command center.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-300 text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <OAuthButtons disabled={loading} />

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[rgba(150,175,230,0.14)]" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-[#0e152c] px-3 text-[11px] font-semibold text-[#6b7796] uppercase tracking-widest rounded-full">
            Or register with email
          </span>
        </div>
      </div>

      <form onSubmit={handleRegister} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <InputGroup
            id="register-first-name"
            label="First Name"
            placeholder="Aditya"
            type="text"
            value={firstName}
            onChange={setFirstName}
            autoComplete="given-name"
            required
          />
          <InputGroup
            id="register-last-name"
            label="Last Name"
            placeholder="Jare"
            type="text"
            value={lastName}
            onChange={setLastName}
            autoComplete="family-name"
            required
          />
        </div>

        <InputGroup
          id="register-email"
          label="Email"
          placeholder="name@company.com"
          type="email"
          value={email}
          onChange={setEmail}
          autoComplete="email"
          required
        />

        <div className="space-y-1.5">
          <label htmlFor="register-password" className="block text-sm font-medium text-[#f3f6ff]">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              className="w-full bg-[#04060f]/75 border border-[rgba(150,175,230,0.22)] rounded-xl h-11 px-4 pr-11 text-[#f3f6ff] placeholder:text-[#6b7796] focus:outline-none focus:border-[#5df0a8] focus:ring-2 focus:ring-[#5df0a8]/20 transition-all"
              type={showPassword ? 'text' : 'password'}
              placeholder="Minimum 8 symbols"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6b7796] hover:text-[#f3f6ff] transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-[#6b7796]">Requires at least 8 symbols.</p>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-[#9aa6c4] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={ageAccepted}
            onChange={(e) => setAgeAccepted(e.target.checked)}
            className="mt-0.5 rounded border-[rgba(150,175,230,0.3)] bg-transparent accent-[#5df0a8]"
            required
          />
          <span className="leading-relaxed">
            I confirm I am at least 18 years old and agree to the{' '}
            <Link to="/terms" className="text-[#5df0a8] underline hover:text-[#2fd38a]">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-[#5df0a8] underline hover:text-[#2fd38a]">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-12 rounded-full bg-gradient-to-b from-[#5df0a8] to-[#2fd38a] text-[#032018] font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_10px_30px_-8px_rgba(93,240,168,0.55)] hover:-translate-y-0.5 hover:shadow-[0_16px_38px_-8px_rgba(93,240,168,0.7)] active:scale-[0.98] transition-all mt-2 disabled:opacity-50"
        >
          <span>{loading ? 'Creating account...' : 'Create Account'}</span>
          {!loading && <ArrowRight className="w-4 h-4" />}
        </button>
      </form>

      <p className="text-center text-sm text-[#9aa6c4]">
        Already have a vault?{' '}
        <Link to="/login" className="text-[#5df0a8] hover:underline font-semibold">
          Log in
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
      <label htmlFor={id} className="block text-sm font-medium text-[#f3f6ff]">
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
        className="w-full bg-[#04060f]/75 border border-[rgba(150,175,230,0.22)] rounded-xl h-11 px-4 text-[#f3f6ff] placeholder:text-[#6b7796] focus:outline-none focus:border-[#5df0a8] focus:ring-2 focus:ring-[#5df0a8]/20 transition-all"
      />
    </div>
  )
}

export default Register
