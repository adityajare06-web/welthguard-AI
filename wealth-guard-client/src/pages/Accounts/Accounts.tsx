import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { TiltCard } from '@components/common/TiltCard'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import {
  Landmark,
  Briefcase,
  LineChart,
  Coins,
  Plus,
  RefreshCw,
  Upload,
  Zap,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react'

const INDIAN_BANKS = [
  'HDFC Bank',
  'ICICI Bank',
  'State Bank of India (SBI)',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'IDFC FIRST Bank',
  'IndusInd Bank',
  'Yes Bank',
  'Other Bank',
]

const INDIAN_BROKERS = [
  'Zerodha Kite',
  'Groww',
  'Angel One',
  'Upstox',
  'Dhan',
  '5paisa',
  'ICICI Direct',
  'HDFC Securities',
  'Kotak Neo',
  'SBI Securities',
  'CDSL / NSDL eCAS',
]

const CRYPTO_PLATFORMS = [
  { label: 'Ethereum (On-Chain Public Address)', chain: 'ethereum' },
  { label: 'Bitcoin (On-Chain Public Address)', chain: 'bitcoin' },
  { label: 'Polygon (On-Chain Public Address)', chain: 'polygon' },
  { label: 'Solana (On-Chain Public Address)', chain: 'solana' },
  { label: 'CoinDCX', chain: 'coindcx' },
  { label: 'CoinSwitch', chain: 'coinswitch' },
  { label: 'Binance', chain: 'binance' },
]

function parseNotes(notes?: string): Record<string, any> {
  if (!notes) return {}
  try {
    return JSON.parse(notes)
  } catch {
    return {}
  }
}

export function Accounts() {
  const { user } = useAuth()
  const { triggerBurst, ParticleLayer } = useParticleBurst()
  const [accountType, setAccountType] = useState<'salary' | 'savings' | 'demat' | 'crypto_wallet'>('salary')
  const [name, setName] = useState('')
  const [institution, setInstitution] = useState('HDFC Bank')
  const [accountNumber, setAccountNumber] = useState('')
  const [ifsc, setIfsc] = useState('')
  const [balance, setBalance] = useState('')
  const [blockchain, setBlockchain] = useState('ethereum')
  const [walletAddress, setWalletAddress] = useState('')
  const [autoSalaryAmount, setAutoSalaryAmount] = useState('')
  const [msg, setMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')

  const [importTarget, setImportTarget] = useState<any | null>(null)
  const [rawImportText, setRawImportText] = useState('')
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null)
  const [pdfPassword, setPdfPassword] = useState('')

  const [brokerSyncTarget, setBrokerSyncTarget] = useState<any | null>(null)
  const [brokerMode, setBrokerMode] = useState<'angel_one' | 'dhan' | 'upstox'>('angel_one')
  const [angelForm, setAngelForm] = useState({ api_key: '', client_code: '', pin: '', totp: '' })
  const [brokerToken, setBrokerToken] = useState('')

  const { data: accounts, isLoading, refetch } = useQuery({
    queryKey: ['connected-accounts', user?.id],
    queryFn: () => api.getAccounts(),
    enabled: !!user,
  })

  const createAccountMut = useMutation({
    mutationFn: (payload: any) => api.createAccount(payload),
    onSuccess: () => {
      refetch()
      setName('')
      setAccountNumber('')
      setIfsc('')
      setBalance('')
      setWalletAddress('')
      setAutoSalaryAmount('')
      setErrMsg('')
      setMsg('Connected account added.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(err?.response?.data?.detail || 'Failed to add account.')
    },
  })

  const deleteAccountMut = useMutation({
    mutationFn: (id: string) => api.deleteAccount(id),
    onSuccess: () => {
      refetch()
      setMsg('Account removed.')
    },
  })

  const syncCryptoMut = useMutation({
    mutationFn: (acc: any) => {
      const meta = parseNotes(acc.notes)
      return api.syncCryptoAccount(acc.id, {
        blockchain: meta.blockchain || 'ethereum',
        wallet_address: meta.wallet_address || acc.account_number_masked,
      })
    },
    onSuccess: (res: any) => {
      refetch()
      setErrMsg('')
      setMsg(`Synced ${res.native_balance?.toFixed(5)} ${res.symbol} (₹${Number(res.synced_balance || 0).toLocaleString('en-IN')}).`)
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(err?.response?.data?.detail || 'On-chain crypto sync failed.')
    },
  })

  const importStatementMut = useMutation({
    mutationFn: ({
      id,
      raw_text,
      pdfFile,
      password,
    }: {
      id: string
      raw_text: string
      pdfFile?: File | null
      password?: string
    }) =>
      pdfFile
        ? api.importAccountPdf(id, pdfFile, password)
        : api.importAccountStatement(id, raw_text),
    onSuccess: (res: any) => {
      refetch()
      setImportTarget(null)
      setRawImportText('')
      setSelectedPdfFile(null)
      setPdfPassword('')
      setErrMsg('')
      setMsg(
        res.mode === 'holdings'
          ? `Imported ${res.imported_count} stock holdings automatically into your Demat & Portfolio.`
          : `Auto-imported ${res.imported_count} transactions (net ₹${Number(res.net_change || 0).toLocaleString('en-IN')}).`
      )
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      const detail =
        err?.response?.data?.error?.message ||
        err?.response?.data?.detail ||
        err?.message ||
        'Auto-import failed.'
      setErrMsg(detail)
    },
  })

  const runRecurringMut = useMutation({
    mutationFn: (acc: any) => api.triggerAccountRecurring(acc.id, {}),
    onSuccess: (res: any) => {
      refetch()
      setErrMsg('')
      setMsg(`Posted recurring ${res.type} of ₹${Number(res.transaction_amount || 0).toLocaleString('en-IN')}.`)
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(err?.response?.data?.detail || 'Failed to post recurring entry.')
    },
  })

  const syncAngelOneMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.syncAngelOne(id, data),
    onSuccess: (res: any) => {
      refetch()
      setBrokerSyncTarget(null)
      setAngelForm((p) => ({ ...p, pin: '', totp: '' }))
      setErrMsg('')
      setMsg(
        `Synced ${res.synced_count} live holdings from Angel One (Value ₹${Number(res.total_value || 0).toLocaleString('en-IN')}).`
      )
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(err?.response?.data?.detail || 'Angel One SmartAPI sync failed.')
    },
  })

  const syncBrokerTokenMut = useMutation({
    mutationFn: ({ id, broker, access_token }: { id: string; broker: 'dhan' | 'upstox'; access_token: string }) =>
      api.syncBrokerToken(id, { broker, access_token }),
    onSuccess: (res: any) => {
      refetch()
      setBrokerSyncTarget(null)
      setBrokerToken('')
      setErrMsg('')
      setMsg(
        `Synced ${res.synced_count} live holdings (Value ₹${Number(res.total_value || 0).toLocaleString('en-IN')}).`
      )
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(err?.response?.data?.detail || 'Broker API sync failed.')
    },
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton count={1} />
          <CardSkeleton count={1} />
          <CardSkeleton count={1} />
        </div>
        <CardSkeleton count={3} />
      </div>
    )
  }

  const accountList: any[] = Array.isArray(accounts) ? accounts : []
  const totalBalance = accountList.reduce((s, a) => s + Number(a.balance || 0), 0)
  const bankBalance = accountList
    .filter((a) => a.type === 'salary' || a.type === 'savings')
    .reduce((s, a) => s + Number(a.balance || 0), 0)
  const investCryptoBalance = accountList
    .filter((a) => a.type === 'demat' || a.type === 'crypto_wallet')
    .reduce((s, a) => s + Number(a.balance || 0), 0)

  const handleTypeSwitch = (t: 'salary' | 'savings' | 'demat' | 'crypto_wallet') => {
    setAccountType(t)
    if (t === 'salary' || t === 'savings') setInstitution(INDIAN_BANKS[0])
    else if (t === 'demat') setInstitution(INDIAN_BROKERS[0])
    else {
      setInstitution(CRYPTO_PLATFORMS[0].label)
      setBlockchain(CRYPTO_PLATFORMS[0].chain)
    }
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    setErrMsg('')
    setMsg('')
    const meta: Record<string, any> = {}
    if (accountType === 'crypto_wallet') {
      meta.blockchain = blockchain
      meta.wallet_address = walletAddress.trim()
    }
    if ((accountType === 'salary' || accountType === 'savings') && autoSalaryAmount) {
      meta.auto_amount = parseFloat(autoSalaryAmount) || 0
    }
    createAccountMut.mutate({
      name: name.trim() || `${institution} ${accountType.replace('_', ' ')}`,
      type: accountType,
      initial_balance: parseFloat(balance) || 0,
      currency: 'INR',
      institution,
      account_number_masked:
        accountType === 'crypto_wallet' ? walletAddress.trim().slice(0, 46) : accountNumber.trim() || undefined,
      ifsc_code: ifsc.trim().toUpperCase() || undefined,
      sync_enabled: accountType === 'crypto_wallet' && Boolean(walletAddress.trim()),
      notes: Object.keys(meta).length ? JSON.stringify(meta) : undefined,
    })
  }

  const handleStatementFile = (file?: File) => {
    if (!file) return
    if (file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
      setSelectedPdfFile(file)
      setRawImportText('')
      return
    }
    setSelectedPdfFile(null)
    const reader = new FileReader()
    reader.onload = () => setRawImportText(String(reader.result || ''))
    reader.readAsText(file)
  }

  const typeBadge = (t: string) => {
    switch (t) {
      case 'salary':
        return { label: 'Salary', icon: Briefcase }
      case 'demat':
        return { label: 'Demat (India)', icon: LineChart }
      case 'crypto_wallet':
        return { label: 'Crypto', icon: Coins }
      default:
        return { label: 'Savings', icon: Landmark }
    }
  }

  return (
    <div className="space-y-6">
      <ParticleLayer />

      <div className="card card-glow p-5">
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
          Connected Accounts &amp; Auto-Sync
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-white [.light_&]:text-neutral-950 mt-1">
          Accounts Hub
        </h2>
        <p className="text-sm text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
          Link Salary, Savings, Indian Demat brokers, and Crypto wallets to auto-import transactions, salary, and holdings.
        </p>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 scene-3d">
        <TiltCard className="card-glow p-5 space-y-1">
          <p className="text-xs text-zinc-400">Total Linked Capital</p>
          <p className="text-2xl font-mono font-semibold text-white tabular-nums">
            ₹{totalBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-500">{accountList.length} connected accounts</p>
        </TiltCard>
        <TiltCard className="card-glow p-5 space-y-1">
          <p className="text-xs text-zinc-400">Salary &amp; Bank Liquidity</p>
          <p className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
            ₹{bankBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-500">Auto-categorized bank cashflow</p>
        </TiltCard>
        <TiltCard className="card-glow p-5 space-y-1">
          <p className="text-xs text-zinc-400">Demat &amp; Crypto Synced</p>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            ₹{investCryptoBalance.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-zinc-500">Indian brokers &amp; on-chain wallets</p>
        </TiltCard>
      </div>

      {errMsg && (
        <div className="p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Connect Account Form */}
        <div className="lg:col-span-4">
          <div className="card">
            <div className="card-header">
              <h3 className="text-sm font-semibold text-white">Connect New Account</h3>
            </div>
            <form onSubmit={handleCreate} className="card-body space-y-4">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#09090C] border border-white/[0.08]">
                {[
                  { id: 'salary', label: 'Salary' },
                  { id: 'savings', label: 'Savings' },
                  { id: 'demat', label: 'Demat' },
                  { id: 'crypto_wallet', label: 'Crypto' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTypeSwitch(tab.id as any)}
                    className={`py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      accountType === tab.id
                        ? 'bg-white text-black font-semibold'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  {accountType === 'demat'
                    ? 'Indian Broker'
                    : accountType === 'crypto_wallet'
                    ? 'Blockchain / Exchange'
                    : 'Bank Name'}
                </label>
                <select
                  className="input"
                  value={institution}
                  onChange={(e) => {
                    const val = e.target.value
                    setInstitution(val)
                    const found = CRYPTO_PLATFORMS.find((c) => c.label === val)
                    if (found) setBlockchain(found.chain)
                  }}
                >
                  {(accountType === 'demat'
                    ? INDIAN_BROKERS
                    : accountType === 'crypto_wallet'
                    ? CRYPTO_PLATFORMS.map((c) => c.label)
                    : INDIAN_BANKS
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Account Label</label>
                <input
                  type="text"
                  className="input"
                  placeholder={
                    accountType === 'demat'
                      ? 'e.g. Zerodha Primary Demat'
                      : accountType === 'crypto_wallet'
                      ? 'e.g. ETH Main Vault'
                      : 'e.g. HDFC Salary Account'
                  }
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              {accountType === 'crypto_wallet' ? (
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Public Wallet Address (for live auto-sync)
                  </label>
                  <input
                    type="text"
                    className="input font-mono text-xs"
                    placeholder="0x... / bc1... / Solana address"
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                  />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      {accountType === 'demat' ? 'BO ID / Client ID' : 'A/C Last 4 Digits'}
                    </label>
                    <input
                      type="text"
                      className="input font-mono"
                      placeholder={accountType === 'demat' ? 'AB1234' : 'XXXX1234'}
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      {accountType === 'demat' ? 'Depository' : 'IFSC (Optional)'}
                    </label>
                    <input
                      type="text"
                      className="input font-mono uppercase"
                      placeholder={accountType === 'demat' ? 'CDSL' : 'HDFC0001234'}
                      value={ifsc}
                      onChange={(e) => setIfsc(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                    Current Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    className="input font-mono"
                    placeholder="0.00"
                    value={balance}
                    onChange={(e) => setBalance(e.target.value)}
                  />
                </div>
                {(accountType === 'salary' || accountType === 'savings') && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                      Auto-Salary / Fixed (₹)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      className="input font-mono"
                      placeholder="e.g. 85000"
                      value={autoSalaryAmount}
                      onChange={(e) => setAutoSalaryAmount(e.target.value)}
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={createAccountMut.isPending}
                className="btn-primary w-full py-2.5"
              >
                <Plus className="w-4 h-4" />
                <span>{createAccountMut.isPending ? 'Connecting...' : 'Connect Account'}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Connected Accounts List */}
        <div className="lg:col-span-8 space-y-4">
          {accountList.length > 0 ? (
            accountList.map((acc) => {
              const badge = typeBadge(acc.type)
              const Icon = badge.icon
              const meta = parseNotes(acc.notes)
              const canCryptoSync =
                acc.type === 'crypto_wallet' &&
                ['bitcoin', 'btc', 'ethereum', 'eth', 'polygon', 'matic', 'solana', 'sol'].includes(
                  String(meta.blockchain || '').toLowerCase()
                )
              const hasAutoAmount = Number(meta.auto_amount || 0) > 0

              return (
                <div key={acc.id} className="card p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-white/[0.05] border border-white/[0.1] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-zinc-200" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-white">{acc.name}</h4>
                          <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/[0.06] text-zinc-300 border border-white/[0.1]">
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-400 mt-0.5 font-mono">
                          {acc.institution}
                          {acc.account_number_masked ? ` · ${acc.account_number_masked}` : ''}
                          {acc.last_synced_at
                            ? ` · Synced ${new Date(acc.last_synced_at).toLocaleDateString('en-IN')}`
                            : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-right">
                        <p className="text-lg font-mono font-semibold text-white tabular-nums">
                          ₹{Number(acc.balance || 0).toLocaleString('en-IN')}
                        </p>
                        {meta.native_balance !== undefined && (
                          <p className="text-[11px] font-mono text-zinc-400">
                            {Number(meta.native_balance).toFixed(5)} {meta.symbol}
                          </p>
                        )}
                      </div>
                      <HoldToConfirmButton
                        iconOnly
                        onConfirm={() => deleteAccountMut.mutate(acc.id)}
                      />
                    </div>
                  </div>

                  {/* Quick Auto-Sync Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.06]">
                    {acc.type === 'demat' && (
                      <button
                        type="button"
                        onClick={() => {
                          const inst = String(acc.institution || '').toLowerCase()
                          setBrokerMode(
                            inst.includes('dhan') ? 'dhan' : inst.includes('upstox') ? 'upstox' : 'angel_one'
                          )
                          setAngelForm((p) => ({
                            ...p,
                            client_code: meta.client_code || acc.account_number_masked || p.client_code,
                          }))
                          setBrokerSyncTarget(acc)
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Sync Live Broker API</span>
                      </button>
                    )}

                    {canCryptoSync && (
                      <button
                        type="button"
                        onClick={() => syncCryptoMut.mutate(acc)}
                        disabled={syncCryptoMut.isPending}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${syncCryptoMut.isPending ? 'animate-spin' : ''}`} />
                        <span>Sync Live On-Chain</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setImportTarget(acc)
                        setRawImportText('')
                        setSelectedPdfFile(null)
                        setPdfPassword('')
                      }}
                      className="btn-secondary text-xs py-1.5 px-3"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {acc.type === 'demat'
                          ? 'Auto-Import Broker CSV / PDF'
                          : 'Auto-Import Bank PDF / CSV'}
                      </span>
                    </button>

                    {hasAutoAmount && (
                      <button
                        type="button"
                        onClick={() => runRecurringMut.mutate(acc)}
                        disabled={runRecurringMut.isPending}
                        className="btn-secondary text-xs py-1.5 px-3"
                      >
                        <Zap className="w-3.5 h-3.5 text-emerald-400" />
                        <span>
                          Post Monthly {acc.type === 'salary' ? 'Salary' : 'Entry'} (₹
                          {Number(meta.auto_amount).toLocaleString('en-IN')})
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          ) : (
            <div className="card">
              <EmptyState
                icon={Landmark}
                title="No connected accounts yet"
                description="Add your Salary account, Savings bank, Indian Demat broker (Zerodha, Groww, Angel One, Upstox), or Crypto wallet on the left."
              />
            </div>
          )}
        </div>
      </div>

      {/* Statement / Broker CSV Auto-Import Modal */}
      {importTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Auto-Import for {importTarget.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {importTarget.type === 'demat'
                    ? 'Upload PDF/CSV from Zerodha, Groww, Angel One, Upstox, or Dhan.'
                    : 'Upload bank statement PDF/CSV (Slice, HDFC, SBI, ICICI, etc.) or paste SMS/email alerts.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportTarget(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                Upload Statement File (PDF, CSV, or TXT)
              </label>
              <input
                type="file"
                accept=".pdf,.csv,.txt,application/pdf"
                onChange={(e) => handleStatementFile(e.target.files?.[0])}
                className="block w-full text-xs text-zinc-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-medium file:bg-white file:text-black hover:file:bg-zinc-200 cursor-pointer"
              />
            </div>

            {selectedPdfFile ? (
              <div className="p-3.5 rounded-xl bg-[#09090C] border border-emerald-500/30 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-emerald-300 font-medium truncate">
                    PDF ready: {selectedPdfFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPdfFile(null)
                      setPdfPassword('')
                    }}
                    className="text-zinc-400 hover:text-white shrink-0"
                  >
                    Remove
                  </button>
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    PDF Password (only if your bank statement is password-protected)
                  </label>
                  <input
                    type="password"
                    className="input text-xs"
                    placeholder="Optional statement password"
                    value={pdfPassword}
                    onChange={(e) => setPdfPassword(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Or Paste Rows / Bank Alerts
                </label>
                <textarea
                  rows={6}
                  className="input font-mono text-xs"
                  placeholder={
                    importTarget.type === 'demat'
                      ? 'Symbol,Qty,Avg_Price\nRELIANCE,10,2850\nTCS,5,3920\nINFY,12,1640'
                      : 'Credited INR 85000 Monthly Salary\nDebited Rs 450 Swiggy UPI\nDebited Rs 18500 House Rent'
                  }
                  value={rawImportText}
                  onChange={(e) => setRawImportText(e.target.value)}
                />
              </div>
            )}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setImportTarget(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={(!selectedPdfFile && !rawImportText.trim()) || importStatementMut.isPending}
                onClick={() =>
                  importStatementMut.mutate({
                    id: importTarget.id,
                    raw_text: rawImportText,
                    pdfFile: selectedPdfFile,
                    password: pdfPassword,
                  })
                }
                className="btn-primary text-xs py-2 px-4"
              >
                {importStatementMut.isPending ? 'Importing...' : 'Run Auto-Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Indian Broker API Sync Modal (Angel One SmartAPI / Dhan / Upstox) */}
      {brokerSyncTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Live Broker Sync — {brokerSyncTarget.name}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Pull live Demat holdings directly via official broker APIs.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBrokerSyncTarget(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#09090C] border border-white/[0.08]">
              {[
                { id: 'angel_one', label: 'Angel One' },
                { id: 'dhan', label: 'Dhan' },
                { id: 'upstox', label: 'Upstox' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBrokerMode(b.id as any)}
                  className={`py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    brokerMode === b.id ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            {brokerMode === 'angel_one' ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    SmartAPI Key (from smartapi.angelbroking.com)
                  </label>
                  <input
                    type="text"
                    className="input font-mono text-xs"
                    placeholder="e.g. a1b2c3d4"
                    value={angelForm.api_key}
                    onChange={(e) => setAngelForm({ ...angelForm, api_key: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Client ID</label>
                    <input
                      type="text"
                      className="input font-mono text-xs uppercase"
                      placeholder="e.g. A123456"
                      value={angelForm.client_code}
                      onChange={(e) => setAngelForm({ ...angelForm, client_code: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">Trading PIN (MPIN)</label>
                    <input
                      type="password"
                      className="input font-mono text-xs"
                      placeholder="••••"
                      value={angelForm.pin}
                      onChange={(e) => setAngelForm({ ...angelForm, pin: e.target.value })}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    6-Digit Authenticator TOTP
                  </label>
                  <input
                    type="text"
                    maxLength={8}
                    className="input font-mono text-xs"
                    placeholder="123456"
                    value={angelForm.totp}
                    onChange={(e) => setAngelForm({ ...angelForm, totp: e.target.value })}
                  />
                </div>
                <p className="text-[11px] text-zinc-500">
                  PIN &amp; TOTP are used once for this sync and never stored in our database.
                </p>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setBrokerSyncTarget(null)}
                    className="btn-secondary text-xs py-2 px-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={
                      !angelForm.api_key ||
                      !angelForm.client_code ||
                      !angelForm.pin ||
                      !angelForm.totp ||
                      syncAngelOneMut.isPending
                    }
                    onClick={() => syncAngelOneMut.mutate({ id: brokerSyncTarget.id, data: angelForm })}
                    className="btn-primary text-xs py-2 px-4"
                  >
                    {syncAngelOneMut.isPending ? 'Syncing Angel One...' : 'Sync Live Holdings'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    {brokerMode === 'dhan' ? 'Dhan Access Token' : 'Upstox Bearer Access Token'}
                  </label>
                  <textarea
                    rows={3}
                    className="input font-mono text-xs"
                    placeholder="Paste your read-only broker access token"
                    value={brokerToken}
                    onChange={(e) => setBrokerToken(e.target.value)}
                  />
                </div>
                <p className="text-[11px] text-zinc-500">
                  Token is used once to pull holdings and is never stored in the database.
                </p>
                <div className="flex justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setBrokerSyncTarget(null)}
                    className="btn-secondary text-xs py-2 px-4"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!brokerToken.trim() || syncBrokerTokenMut.isPending}
                    onClick={() =>
                      syncBrokerTokenMut.mutate({
                        id: brokerSyncTarget.id,
                        broker: brokerMode as 'dhan' | 'upstox',
                        access_token: brokerToken,
                      })
                    }
                    className="btn-primary text-xs py-2 px-4"
                  >
                    {syncBrokerTokenMut.isPending ? 'Syncing...' : 'Sync Live Holdings'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default Accounts
