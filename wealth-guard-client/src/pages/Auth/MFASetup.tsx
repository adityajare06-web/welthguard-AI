import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '@services/api'

export function MFASetup() {
  const navigate = useNavigate()
  const [qrCode, setQrCode] = useState('')
  const [secret, setSecret] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(true)
  const [verifying, setVerifying] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchMfaSecret = async () => {
      try {
        const data = await api.post<{ secret: string; qr_code: string }>('/auth/mfa/setup')
        setSecret(data.secret)
        setQrCode(data.qr_code)
      } catch (err: any) {
        setError(err.message || 'Failed to initialize MFA setup')
      } finally {
        setLoading(false)
      }
    }
    fetchMfaSecret()
  }, [])

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setVerifying(true)
    setError('')
    try {
      await api.post('/auth/mfa/enable', { code })
      navigate('/security')
    } catch (err: any) {
      setError(err.message || 'Invalid verification code')
    } finally {
      setVerifying(false)
    }
  }

  return (
    <div className="bg-gray-800 rounded-2xl shadow-xl p-8 border border-gray-700">
      <h2 className="text-2xl font-bold text-white mb-2">Setup Two-Factor Auth</h2>
      <p className="text-gray-400 text-sm mb-6">
        Scan the QR code using Google Authenticator or Authy, then enter the 6-digit verification code.
      </p>

      {loading ? (
        <div className="py-8 text-center text-gray-400">Generating setup key...</div>
      ) : (
        <form onSubmit={handleVerify} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-900/40 border border-red-500/50 rounded-lg text-red-300 text-sm">
              {error}
            </div>
          )}

          {qrCode && (
            <div className="flex flex-col items-center p-4 bg-white rounded-xl">
              <img src={qrCode} alt="MFA QR Code" className="w-48 h-48" />
            </div>
          )}

          {secret && (
            <div className="text-center">
              <p className="text-xs text-gray-400 mb-1">Manual Setup Key:</p>
              <code className="bg-gray-900 text-yellow-400 px-3 py-1 rounded font-mono text-sm tracking-wider select-all">
                {secret}
              </code>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1">
              6-Digit Verification Code
            </label>
            <input
              type="text"
              required
              maxLength={6}
              className="w-full px-4 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-center font-mono text-lg tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </div>

          <button
            type="submit"
            disabled={verifying || code.length !== 6}
            className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
          >
            {verifying ? 'Verifying...' : 'Enable 2FA'}
          </button>
        </form>
      )}
    </div>
  )
}

export default MFASetup
