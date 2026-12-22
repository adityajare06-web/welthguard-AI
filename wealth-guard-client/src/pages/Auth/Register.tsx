import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { OAuthButtons } from '@components/auth/OAuthButtons'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'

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
    <div className="w-full space-y-6">
      <div className="space-y-1.5">
        <h2 className="text-3xl font-medium tracking-tight text-white">Create New Profile</h2>
        <p className="text-white/40 text-sm">
          Input your basic details to begin the journey.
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

      <form onSubmit={handleRegister} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
          <label htmlFor="register-password" className="block text-sm font-medium text-white">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              className="w-full bg-brand-gray border-none rounded-xl h-11 px-4 pr-11 text-white placeholder:text-white/20 focus:outline-none focus:ring-2 focus:ring-white/20"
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
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-xs text-white/40">Requires at least 8 symbols.</p>
        </div>

        <label className="flex items-start gap-2.5 text-xs text-white/50 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={ageAccepted}
            onChange={(e) => setAgeAccepted(e.target.checked)}
            className="mt-0.5 rounded border-white/25 bg-transparent"
            required
          />
          <span className="leading-relaxed">
            I confirm I am at least 18 years old and agree to the{' '}
            <Link to="/terms" className="text-white underline hover:text-white/80">
              Terms &amp; Conditions
            </Link>{' '}
            and{' '}
            <Link to="/privacy" className="text-white underline hover:text-white/80">
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full h-14 bg-white text-black font-semibold rounded-xl hover:bg-white/90 active:scale-[0.98] transition-all mt-4 disabled:opacity-50"
        >
          {loading ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="text-center text-sm text-white/40">
        Member of the team?{' '}
        <Link to="/login" className="text-white hover:underline font-medium">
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

export default Register
