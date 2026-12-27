import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@context/AuthContext'
import { useMutation } from '@tanstack/react-query'
import { useTheme } from '@context/ThemeContext'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import { compressAvatarImage, getUserAvatar, setUserAvatar } from '@utils/avatar'
import {
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Shield,
  Download,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Save,
  KeyRound,
} from 'lucide-react'

export function Settings() {
  const { theme, setTheme } = useTheme()
  const { user, updateUser, logout } = useAuth()
  const { triggerBurst, ParticleLayer } = useParticleBurst()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [fullName, setFullName] = useState(user?.full_name || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [riskProfile, setRiskProfile] = useState(String(user?.risk_profile || 'moderate').toLowerCase())
  const [annualIncome, setAnnualIncome] = useState(
    user?.annual_income ? String(user.annual_income) : ''
  )
  const [currency, setCurrency] = useState(user?.currency || 'INR')
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    user?.notifications_enabled ?? true
  )
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() => getUserAvatar(user?.id))
  const [successMsg, setSuccessMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')

  useEffect(() => {
    setAvatarUrl(getUserAvatar(user?.id))
  }, [user?.id])

  const updateProfileMutation = useMutation({
    mutationFn: (payload: any) => api.updateProfile(payload),
    onSuccess: (updated: any) => {
      updateUser(updated)
      setErrMsg('')
      setSuccessMsg('Profile & preferences saved.')
      triggerBurst()
    },
    onError: (err: any) => {
      setSuccessMsg('')
      setErrMsg(err?.response?.data?.detail || 'Failed to save profile.')
    },
  })

  const exportDataMutation = useMutation({
    mutationFn: () => api.requestDataExport({ format: 'csv' }),
    onSuccess: () => {
      setErrMsg('')
      setSuccessMsg('Data export requested! Check your notifications.')
    },
  })

  const deleteDataMutation = useMutation({
    mutationFn: () => api.requestDataDeletion('User request'),
    onSuccess: () => {
      setErrMsg('')
      setSuccessMsg('Account deletion request submitted.')
    },
  })

  const handleAvatarUpload = async (file?: File) => {
    if (!file || !user?.id) return
    try {
      const compressed = await compressAvatarImage(file)
      setUserAvatar(user.id, compressed)
      setAvatarUrl(compressed)
      setErrMsg('')
      setSuccessMsg('Profile picture updated.')
      triggerBurst()
    } catch {
      setErrMsg('Could not process image. Please choose a valid JPG/PNG file.')
    }
  }

  const handleRemoveAvatar = () => {
    if (!user?.id) return
    setUserAvatar(user.id, null)
    setAvatarUrl(null)
    setSuccessMsg('Profile picture removed.')
  }

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    setSuccessMsg('')
    setErrMsg('')
    updateProfileMutation.mutate({
      full_name: fullName.trim() || user?.full_name,
      phone: phone.trim() || null,
      risk_profile: riskProfile,
      annual_income: annualIncome ? parseFloat(annualIncome) : undefined,
      currency,
      theme,
      notifications_enabled: notificationsEnabled,
    })
  }

  const initials = (fullName || user?.email || 'U')
    .split(/\s+/)
    .map((p: string) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <ParticleLayer />

      <div>
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-zinc-400">
          Identity &amp; Preferences
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-white mt-1">
          Profile &amp; Settings
        </h2>
        <p className="text-sm text-zinc-400 mt-0.5">
          Manage your profile picture, investor risk posture, theme, security, and account session.
        </p>
      </div>

      {errMsg && (
        <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Profile Header + Photo Upload */}
      <form onSubmit={handleSaveProfile} className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">User Profile</h3>
          <span className="text-[11px] font-mono text-zinc-400 uppercase">
            KYC: {String(user?.kyc_status || 'PENDING')}
          </span>
        </div>

        <div className="card-body space-y-6">
          {/* Avatar Picker */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-5 border-b border-white/[0.06]">
            <div className="relative w-20 h-20 shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName || 'Profile'}
                  loading="lazy"
                  decoding="async"
                  className="w-20 h-20 rounded-2xl object-cover border border-white/[0.15]"
                />
              ) : (
                <div className="w-20 h-20 rounded-2xl bg-white text-black font-mono text-2xl font-semibold flex items-center justify-center">
                  {initials}
                </div>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-white text-black border border-black/20 flex items-center justify-center shadow-lg hover:bg-zinc-200 transition-colors"
                title="Change profile picture"
              >
                <Camera className="w-4 h-4" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatarUpload(e.target.files?.[0])}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-white">{fullName || user?.email}</p>
              <p className="text-xs text-zinc-400">
                Upload a custom profile picture (JPG, PNG, WebP — automatically cropped to square).
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Change Photo</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={handleRemoveAvatar}
                    className="btn-outline text-xs py-1.5 px-3 text-rose-400 border-rose-500/20 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Editable Profile Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Full Name</label>
              <input
                className="input"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Email Address</label>
              <input
                className="input opacity-60 cursor-not-allowed"
                type="email"
                value={user?.email || ''}
                readOnly
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Phone Number</label>
              <input
                className="input font-mono"
                type="tel"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Annual Income (₹)</label>
              <input
                className="input font-mono"
                type="number"
                placeholder="e.g. 1200000"
                value={annualIncome}
                onChange={(e) => setAnnualIncome(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Risk Profile</label>
              <select
                className="input capitalize"
                value={riskProfile}
                onChange={(e) => setRiskProfile(e.target.value)}
              >
                <option value="conservative">Conservative (Capital Preservation)</option>
                <option value="moderate">Moderate (Balanced Growth)</option>
                <option value="aggressive">Aggressive (High Equity / Growth)</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-zinc-400 block mb-1.5">Base Currency</label>
              <select
                className="input font-mono"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-white/[0.06]">
            <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="rounded border-white/20 bg-transparent"
              />
              <span>Enable portfolio &amp; email notifications (uncheck to unsubscribe)</span>
            </label>

            <button
              type="submit"
              disabled={updateProfileMutation.isPending}
              className="btn-primary text-xs py-2 px-5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{updateProfileMutation.isPending ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Theme Settings */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Appearance &amp; Theme</h3>
        </div>
        <div className="card-body flex flex-wrap gap-2.5">
          {[
            { id: 'dark', label: 'Dark Mode', icon: Moon },
            { id: 'light', label: 'Light Mode', icon: Sun },
            { id: 'system', label: 'System', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon
            const active = theme === opt.id
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id as any)}
                className={active ? 'btn-primary text-xs py-2 px-4' : 'btn-secondary text-xs py-2 px-4'}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Security, Data Export & Logout */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Security, Data &amp; Session</h3>
        </div>
        <div className="card-body space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#09090C] border border-white/[0.06]">
            <div>
              <h4 className="font-medium text-white text-sm flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-zinc-300" /> Two-Factor Authentication (MFA)
              </h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Configure authenticator app 2FA and review trusted devices.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/mfa-setup" className="btn-secondary text-xs py-1.5 px-3.5">
                Setup MFA
              </Link>
              <Link to="/security" className="btn-secondary text-xs py-1.5 px-3.5">
                <Shield className="w-3.5 h-3.5" /> Security Vault
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#09090C] border border-white/[0.06]">
            <div>
              <h4 className="font-medium text-white text-sm">Export Financial Data</h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Download your transactions, holdings, and net worth logs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => exportDataMutation.mutate()}
              className="btn-secondary text-xs py-1.5 px-4"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[#09090C] border border-rose-500/20">
            <div>
              <h4 className="font-medium text-white text-sm">Delete Account</h4>
              <p className="text-xs text-zinc-400 mt-0.5">
                Hold to permanently request deletion of your account and financial records.
              </p>
            </div>
            <HoldToConfirmButton
              label="Hold to Delete Account"
              onConfirm={() => deleteDataMutation.mutate()}
            />
          </div>

          <button
            type="button"
            onClick={logout}
            className="w-full py-2.5 rounded-full border border-rose-500/30 text-rose-400 font-medium text-sm bg-rose-500/10 hover:bg-rose-500/20 transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out of WealthGuard</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default Settings
