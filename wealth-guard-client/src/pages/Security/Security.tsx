import { useAuth } from '@context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'
import { Shield, Lock, CheckCircle2 } from 'lucide-react'

export function Security() {
  const { user } = useAuth()

  // Queries
  const { data: securityStatus, isLoading: securityLoading } = useQuery({
    queryKey: ['security-status', user?.id],
    queryFn: () => api.getSecurityStatus(),
    enabled: !!user,
  })

  const { data: securityAlerts, isLoading: alertsLoading } = useQuery({
    queryKey: ['security-alerts', user?.id],
    queryFn: () => api.getSecurityAlerts(),
    enabled: !!user,
  })

  const { data: trustedDevices, isLoading: devicesLoading } = useQuery({
    queryKey: ['trusted-devices', user?.id],
    queryFn: () => api.getTrustedDevices(),
    enabled: !!user,
  })

  const isLoading = securityLoading || alertsLoading || devicesLoading

  if (isLoading) {
    return <LoadingSpinner fullScreen />
  }

  return (
    <div className="space-y-6 bg-[#090B10]">
      {/* Security Status */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-4">
            <h3 className="text-lg font-medium text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-sky-400 fill-sky-400" /> Security Status
            </h3>
          </div>
          <div className="card-body px-5 py-3 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-slate-400 mb-1 font-medium">2FA Status</p>
              <p className="text-sm font-medium">
                {securityStatus?.two_factor_enabled ? (
                  <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-label text-xs font-semibold">Enabled</span>
                ) : (
                  <span className="px-2 py-1 bg-rose-500/20 text-rose-400 rounded-label text-xs font-semibold">Disabled</span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1 font-medium">Encryption</p>
              <p className="text-sm font-medium">
                {securityStatus?.field_encryption_enabled ? (
                  <span className="px-2 py-1 bg-emerald-500/20 text-emerald-400 rounded-label text-xs font-semibold">Active</span>
                ) : (
                  <span className="px-2 py-1 bg-rose-500/20 text-rose-400 rounded-label text-xs font-semibold">Inactive</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Security Alerts */}
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-4">
            <h3 className="text-lg font-medium text-white">Security Alerts</h3>
          </div>
          <div className="card-body px-5 py-3 space-y-3">
            {securityAlerts?.length > 0 ? (
              <div className="space-y-3">
                {securityAlerts.map((alert: any, index: number) => (
                  <div key={index} className={`p-3 rounded-xl border ${alert.severity === 'critical' ? 'bg-rose-500/20 border-rose-500/50' : 'bg-slate-800/40 border-slate-800/50'}`}>
                    <p className="text-sm font-medium text-white">{alert.title}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{alert.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-4 text-center">
                <CheckCircle2 className="w-8 h-8 text-slate-500 mb-2" />
                <p className="text-sm text-slate-400">All clear — no security alerts detected.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trusted Devices */}
      <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-sky-400 fill-sky-400" /> Trusted Devices
          </h3>
        </div>
        <div className="card-body px-5 py-3">
          <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
            <table className="table text-xs text-slate-300">
              <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                <tr>
                  <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Device</th>
                  <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Type</th>
                  <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Last Used</th>
                  <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {trustedDevices?.map((device: any, index: number) => (
                  <tr key={index}>
                    <td className="font-medium px-4 py-3 text-slate-100">{device.device_fingerprint}</td>
                    <td className="px-4 py-3 text-slate-400">{device.device_type}</td>
                    <td className="px-4 py-3 text-slate-400 font-mono">{device.last_used_at ? new Date(device.last_used_at).toLocaleDateString() : 'Never'}</td>
                    <td>
                      <button className="text-xs text-sky-400 hover:underline">Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Security