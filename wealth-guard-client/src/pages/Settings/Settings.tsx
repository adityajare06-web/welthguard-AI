import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { useTheme } from '@context/ThemeContext'
import { CardSkeleton } from '@components/common/LoadingSpinner'
import { api } from '@services/api'

export function Settings() {
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuth()
  const [successMsg, setSuccessMsg] = useState('')

  const {
    data: profile,
    isLoading: profileLoading,
  } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: () => Promise.resolve(user),
    enabled: !!user,
    refetchOnWindowFocus: false,
  })

  const exportDataMutation = useMutation({
    mutationFn: () => api.requestDataExport({ format: 'csv' }),
    onSuccess: () => setSuccessMsg('Data export requested successfully! Check your notifications.'),
  })

  const deleteDataMutation = useMutation({
    mutationFn: () => api.requestDataDeletion('User request'),
    onSuccess: () => setSuccessMsg('Data deletion request submitted.'),
  })

  if (profileLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <CardSkeleton count={3} />
      </div>
    )
  }

  const currentUser = profile || user

  return (
    <div className="space-y-6 bg-[#090B10] max-w-4xl mx-auto">
      {successMsg && (
        <div className="p-4 rounded-xl rounded-ltr-none border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-3 animate-fade-in">
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {/* Profile Section */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">User Profile</h3>
        </div>
        <div className="card-body px-5 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs text-slate-400 block mb-1">Full Name</label>
              <input
                className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                type="text"
                value={currentUser?.full_name || ''}
                readOnly
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 block mb-1">Email Address</label>
              <input
                className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500"
                type="email"
                value={currentUser?.email || ''}
                readOnly
              />
            </div>
          </div>
        </div>
      </div>

      {/* Theme Settings */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">Appearance & Theme</h3>
        </div>
        <div className="card-body px-5 py-4">
          <div className="flex gap-3">
            <button
              onClick={() => setTheme('light')}
              className={`px-5 py-2 rounded-xl font-medium text-sm transition-all border ${theme === 'light' ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-sky-400/30 shadow-lg shadow-sky-500/25' : 'bg-[#121620] text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'}`}
            >
              Light Mode
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`px-5 py-2 rounded-xl font-medium text-sm transition-all border ${theme === 'dark' ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white border-sky-400/30 shadow-lg shadow-sky-500/25' : 'bg-[#121620] text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'}`}
            >
              Dark Mode
            </button>
          </div>
        </div>
      </div>

      {/* Security & Data Actions */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">Data & Security</h3>
        </div>
        <div className="card-body px-5 py-4 space-y-4">
          <div className="flex items-center justify-between p-4 bg-[#0A0D14] rounded-xl border border-slate-800/60">
            <div>
              <h4 className="font-medium text-white text-sm">Export Financial Data</h4>
              <p className="text-xs text-slate-400 mt-0.5">Download all your transactions, holdings, and net worth logs.</p>
            </div>
            <button
              onClick={() => exportDataMutation.mutate()}
              className="btn btn-outline rounded-xl py-2 px-4 text-sm"
            >
              Export CSV
            </button>
          </div>

          <div className="flex items-center justify-between p-4 bg-[#0A0D14] rounded-xl border border-slate-800/60">
            <div>
              <h4 className="font-medium text-white text-sm">Request Account Deletion</h4>
              <p className="text-xs text-slate-400 mt-0.5">Permanently delete your account and all associated financial records.</p>
            </div>
            <button
              onClick={() => {
                if (confirm('Are you sure you want to delete your account?')) {
                  deleteDataMutation.mutate()
                }
              }}
              className="btn btn-outline rounded-xl py-2 px-4 text-sm text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
            >
              Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-body px-5 py-4">
          <button
            onClick={logout}
            className="w-full py-3 rounded-xl border border-rose-500/30 text-rose-400 font-medium text-sm bg-rose-500/10 hover:bg-rose-500/20 transition-colors"
          >
            Sign Out of Wealth Guard AI
          </button>
        </div>
      </div>
    </div>
  )
}

export default Settings
