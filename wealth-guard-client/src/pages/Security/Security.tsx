import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { api } from '@services/api'
import { Shield, Lock, CheckCircle2 } from 'lucide-react'

export function Security() {
  const { user } = useAuth()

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

  const {
    data: trustedDevices,
    isLoading: devicesLoading,
    refetch: refetchDevices,
  } = useQuery({
    queryKey: ['trusted-devices', user?.id],
    queryFn: () => api.getTrustedDevices(),
    enabled: !!user,
  })

  const revokeDeviceMutation = useMutation({
    mutationFn: (deviceId: string) => api.revokeTrustedDevice(deviceId),
    onSuccess: () => {
      refetchDevices()
    },
  })

  if (securityLoading || alertsLoading || devicesLoading) {
    return (
      <div className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={4} />
      </div>
    )
  }

  const alertsList: any[] = Array.isArray(securityAlerts) ? securityAlerts : []
  const devicesList: any[] = Array.isArray(trustedDevices) ? trustedDevices : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">Security &amp; Vault</h2>
        <p className="text-sm text-zinc-400 mt-0.5">
          Monitor encryption posture, security alerts, and authorized devices.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Security Status */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" /> Security Posture
            </h3>
          </div>
          <div className="card-body grid grid-cols-2 gap-4">
            <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
              <p className="text-xs text-zinc-400 mb-1.5">Two-Factor Auth</p>
              {securityStatus?.two_factor_enabled ? (
                <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Enabled
                </span>
              ) : (
                <span className="badge bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  Disabled
                </span>
              )}
            </div>
            <div className="p-3.5 rounded-lg bg-[#0D1016] border border-white/[0.06]">
              <p className="text-xs text-zinc-400 mb-1.5">Field Encryption</p>
              {securityStatus?.field_encryption_enabled ? (
                <span className="badge bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  AES-256 Active
                </span>
              ) : (
                <span className="badge bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  Inactive
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Security Alerts */}
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white">Security Alerts</h3>
            <span className="text-xs font-mono text-zinc-500">{alertsList.length} active</span>
          </div>
          <div className="card-body space-y-2.5">
            {alertsList.length > 0 ? (
              alertsList.map((alert: any, index: number) => (
                <div
                  key={alert.id || index}
                  className={`p-3 rounded-lg border ${
                    alert.severity === 'critical'
                      ? 'bg-rose-500/10 border-rose-500/30'
                      : 'bg-[#0D1016] border-white/[0.06]'
                  }`}
                >
                  <p className="text-xs font-semibold text-white">{alert.title}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{alert.message}</p>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-500 mb-2" />
                <p className="text-xs text-zinc-400">All clear — no security alerts detected.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Trusted Devices */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-zinc-400" /> Trusted Devices
          </h3>
          <span className="text-xs font-mono text-zinc-500">{devicesList.length} devices</span>
        </div>
        <div className="p-0">
          {devicesList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Device</th>
                    <th>Type</th>
                    <th>Last Used</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {devicesList.map((device: any, index: number) => (
                    <tr key={device.id || index}>
                      <td className="font-mono text-zinc-200">{device.device_fingerprint}</td>
                      <td className="text-zinc-400">{device.device_type}</td>
                      <td className="text-zinc-400 font-mono">
                        {device.last_used_at
                          ? new Date(device.last_used_at).toLocaleDateString('en-IN')
                          : 'Never'}
                      </td>
                      <td className="text-right">
                        <HoldToConfirmButton
                          label="Hold to revoke"
                          onConfirm={() => revokeDeviceMutation.mutate(device.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Shield}
              title="No registered trusted devices"
              description="Authorized sessions and hardware devices will appear here once registered."
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default Security
