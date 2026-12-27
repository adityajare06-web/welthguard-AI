import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { CardSkeleton, TableSkeleton } from '@components/common/LoadingSpinner'
import { EmptyState } from '@components/common/EmptyState'
import { HoldToConfirmButton } from '@components/common/HoldToConfirmButton'
import { useParticleBurst } from '@components/common/ParticleBurst'
import { api } from '@services/api'
import { AlertCircle, CheckCircle2, Plus, Building2, Coins, CreditCard } from 'lucide-react'

function extractErr(err: any, fallback: string): string {
  const detail = err?.response?.data?.detail
  if (Array.isArray(detail)) {
    return detail.map((d: any) => d?.msg || String(d)).join(', ')
  }
  return detail || err?.response?.data?.error?.message || fallback
}

export function NetWorth() {
  const { user } = useAuth()
  const [activeForm, setActiveForm] = useState<'property' | 'crypto' | 'debt' | null>(null)
  const { triggerBurst, ParticleLayer } = useParticleBurst()

  const [propForm, setPropForm] = useState({
    name: '',
    property_type: 'residential',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    purchase_date: new Date().toISOString().split('T')[0],
    purchase_value: '',
    current_value: '',
  })
  const [cryptoForm, setCryptoForm] = useState({
    name: '',
    wallet_type: 'hot_wallet',
    address: '',
    blockchain: 'bitcoin',
    balance: '',
    balance_usd: '',
  })
  const [debtForm, setDebtForm] = useState({
    name: '',
    debt_type: 'home_loan',
    outstanding_amount: '',
    interest_rate: '',
    emi_amount: '',
    start_date: new Date().toISOString().split('T')[0],
  })

  const [msg, setMsg] = useState('')
  const [errMsg, setErrMsg] = useState('')

  const { data: netWorth, isLoading: netWorthLoading, refetch: refetchNetWorth } = useQuery({
    queryKey: ['networth', user?.id],
    queryFn: () => api.getNetWorth(),
    enabled: !!user,
  })

  const { data: properties, isLoading: propertiesLoading, refetch: refetchProperties } = useQuery({
    queryKey: ['properties', user?.id],
    queryFn: () => api.getProperties(),
    enabled: !!user,
  })

  const { data: cryptoWallets, isLoading: cryptoLoading, refetch: refetchCrypto } = useQuery({
    queryKey: ['crypto-wallets', user?.id],
    queryFn: () => api.getCryptoWallets(),
    enabled: !!user,
  })

  const { data: debts, isLoading: debtsLoading, refetch: refetchDebts } = useQuery({
    queryKey: ['debts', user?.id],
    queryFn: () => api.getDebts(),
    enabled: !!user,
  })

  const addPropertyMut = useMutation({
    mutationFn: (data: any) => api.createProperty(data),
    onSuccess: () => {
      refetchProperties()
      refetchNetWorth()
      setActiveForm(null)
      setPropForm({
        name: '',
        property_type: 'residential',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400001',
        purchase_date: new Date().toISOString().split('T')[0],
        purchase_value: '',
        current_value: '',
      })
      setErrMsg('')
      setMsg('Property asset added.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to add property asset.'))
    },
  })

  const addCryptoMut = useMutation({
    mutationFn: (data: any) => api.createCryptoWallet(data),
    onSuccess: () => {
      refetchCrypto()
      refetchNetWorth()
      setActiveForm(null)
      setCryptoForm({
        name: '',
        wallet_type: 'hot_wallet',
        address: '',
        blockchain: 'bitcoin',
        balance: '',
        balance_usd: '',
      })
      setErrMsg('')
      setMsg('Crypto wallet added.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to add crypto wallet.'))
    },
  })

  const addDebtMut = useMutation({
    mutationFn: (data: any) => api.createDebt(data),
    onSuccess: () => {
      refetchDebts()
      refetchNetWorth()
      setActiveForm(null)
      setDebtForm({
        name: '',
        debt_type: 'home_loan',
        outstanding_amount: '',
        interest_rate: '',
        emi_amount: '',
        start_date: new Date().toISOString().split('T')[0],
      })
      setErrMsg('')
      setMsg('Debt liability added.')
      triggerBurst()
    },
    onError: (err: any) => {
      setMsg('')
      setErrMsg(extractErr(err, 'Failed to add debt liability.'))
    },
  })

  const deletePropertyMut = useMutation({
    mutationFn: (id: string) => api.deleteProperty(id),
    onSuccess: () => { refetchProperties(); refetchNetWorth() },
  })

  const deleteCryptoMut = useMutation({
    mutationFn: (id: string) => api.deleteCryptoWallet(id),
    onSuccess: () => { refetchCrypto(); refetchNetWorth() },
  })

  const deleteDebtMut = useMutation({
    mutationFn: (id: string) => api.deleteDebt(id),
    onSuccess: () => { refetchDebts(); refetchNetWorth() },
  })

  if (netWorthLoading || propertiesLoading || cryptoLoading || debtsLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </div>
        <TableSkeleton rows={5} />
      </div>
    )
  }

  const propList: any[] = Array.isArray(properties) ? properties : []
  const cryptoList: any[] = Array.isArray(cryptoWallets) ? cryptoWallets : []
  const debtList: any[] = Array.isArray(debts) ? debts : []

  const summary = {
    total_assets: Number(netWorth?.total_assets || 0),
    total_liabilities: Number(netWorth?.total_liabilities || 0),
    net_worth: Number(netWorth?.net_worth || 0),
  }

  return (
    <div className="space-y-6">
      <ParticleLayer />
      <div className="card card-glow p-5">
        <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-sky-400">
          Consolidated Balance Sheet
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-white [.light_&]:text-neutral-950 mt-1">
          Net Worth
        </h2>
        <p className="text-sm text-zinc-400 [.light_&]:text-neutral-500 mt-0.5">
          Track real estate, digital assets, and liabilities in one balance sheet.
        </p>
      </div>

      {errMsg && (
        <div className="p-3.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}
      {msg && (
        <div className="p-3.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-sm flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">Total Assets</span>
          <p className="stat-value text-emerald-400">₹{summary.total_assets.toLocaleString('en-IN')}</p>
        </div>
        <div className="card p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">Total Liabilities</span>
          <p className="stat-value text-rose-400">₹{summary.total_liabilities.toLocaleString('en-IN')}</p>
        </div>
        <div className="card p-5 space-y-1.5">
          <span className="text-xs font-medium text-zinc-400">Net Worth</span>
          <p className="stat-value text-white">₹{summary.net_worth.toLocaleString('en-IN')}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => setActiveForm(activeForm === 'property' ? null : 'property')}
          className="btn-primary text-xs py-2 px-4"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Property</span>
        </button>
        <button
          onClick={() => setActiveForm(activeForm === 'crypto' ? null : 'crypto')}
          className="btn-secondary text-xs py-2 px-4"
        >
          <Plus className="w-3.5 h-3.5 text-emerald-400" />
          <span>Add Crypto Wallet</span>
        </button>
        <button
          onClick={() => setActiveForm(activeForm === 'debt' ? null : 'debt')}
          className="btn-secondary text-xs py-2 px-4"
        >
          <Plus className="w-3.5 h-3.5 text-rose-400" />
          <span>Add Debt / Loan</span>
        </button>
      </div>

      {/* Add Property Form */}
      {activeForm === 'property' && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-zinc-400" /> Add Property Asset
            </h3>
          </div>
          <div className="card-body">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                addPropertyMut.mutate({
                  name: propForm.name,
                  property_type: propForm.property_type,
                  address: propForm.city,
                  city: propForm.city,
                  state: propForm.state,
                  pincode: propForm.pincode || '400001',
                  purchase_date: propForm.purchase_date,
                  purchase_value: parseFloat(propForm.purchase_value || '0'),
                  current_value: parseFloat(propForm.current_value || '0'),
                })
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Property Name</label>
                  <input
                    className="input"
                    placeholder="e.g. 2BHK Apartment"
                    value={propForm.name}
                    onChange={(e) => setPropForm({ ...propForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Type</label>
                  <select
                    className="input"
                    value={propForm.property_type}
                    onChange={(e) => setPropForm({ ...propForm, property_type: e.target.value })}
                  >
                    <option value="residential">Residential</option>
                    <option value="commercial">Commercial</option>
                    <option value="land">Land</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">City</label>
                  <input
                    className="input"
                    placeholder="Mumbai"
                    value={propForm.city}
                    onChange={(e) => setPropForm({ ...propForm, city: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Purchase Value (₹)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    min="1"
                    placeholder="5000000"
                    value={propForm.purchase_value}
                    onChange={(e) => setPropForm({ ...propForm, purchase_value: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Current Market Value (₹)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    min="1"
                    placeholder="6500000"
                    value={propForm.current_value}
                    onChange={(e) => setPropForm({ ...propForm, current_value: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Purchase Date</label>
                  <input
                    className="input font-mono"
                    type="date"
                    value={propForm.purchase_date}
                    onChange={(e) => setPropForm({ ...propForm, purchase_date: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full" disabled={addPropertyMut.isPending}>
                {addPropertyMut.isPending ? 'Saving...' : 'Save Property'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Crypto Form */}
      {activeForm === 'crypto' && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-400" /> Add Crypto Wallet
            </h3>
          </div>
          <div className="card-body">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                addCryptoMut.mutate({
                  name: cryptoForm.name,
                  wallet_type: cryptoForm.wallet_type,
                  address: cryptoForm.address.trim() || `wallet_${Date.now()}`,
                  blockchain: cryptoForm.blockchain,
                  balance: parseFloat(cryptoForm.balance || '0'),
                  balance_usd: parseFloat(cryptoForm.balance_usd || '0'),
                })
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Wallet Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Ledger Cold Wallet"
                    value={cryptoForm.name}
                    onChange={(e) => setCryptoForm({ ...cryptoForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Blockchain</label>
                  <select
                    className="input"
                    value={cryptoForm.blockchain}
                    onChange={(e) => setCryptoForm({ ...cryptoForm, blockchain: e.target.value })}
                  >
                    <option value="bitcoin">Bitcoin (BTC)</option>
                    <option value="ethereum">Ethereum (ETH)</option>
                    <option value="solana">Solana (SOL)</option>
                    <option value="polygon">Polygon (MATIC)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Wallet Address</label>
                  <input
                    className="input font-mono"
                    placeholder="0x... or bc1..."
                    value={cryptoForm.address}
                    onChange={(e) => setCryptoForm({ ...cryptoForm, address: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Coin Balance</label>
                  <input
                    className="input font-mono"
                    type="number"
                    step="0.0001"
                    min="0"
                    placeholder="0.5"
                    value={cryptoForm.balance}
                    onChange={(e) => setCryptoForm({ ...cryptoForm, balance: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Value in USD ($)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    min="0"
                    placeholder="30000"
                    value={cryptoForm.balance_usd}
                    onChange={(e) => setCryptoForm({ ...cryptoForm, balance_usd: e.target.value })}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full" disabled={addCryptoMut.isPending}>
                {addCryptoMut.isPending ? 'Saving...' : 'Save Crypto Wallet'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Debt Form */}
      {activeForm === 'debt' && (
        <div className="card">
          <div className="card-header">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-rose-400" /> Add Debt / Liability
            </h3>
          </div>
          <div className="card-body">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const outstanding = parseFloat(debtForm.outstanding_amount || '0')
                addDebtMut.mutate({
                  name: debtForm.name,
                  debt_type: debtForm.debt_type,
                  principal_amount: outstanding,
                  outstanding_amount: outstanding,
                  interest_rate: parseFloat(debtForm.interest_rate || '0'),
                  emi_amount: parseFloat(debtForm.emi_amount || '0'),
                  start_date: debtForm.start_date,
                })
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Debt / Loan Name</label>
                  <input
                    className="input"
                    placeholder="e.g. HDFC Home Loan"
                    value={debtForm.name}
                    onChange={(e) => setDebtForm({ ...debtForm, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Type</label>
                  <select
                    className="input"
                    value={debtForm.debt_type}
                    onChange={(e) => setDebtForm({ ...debtForm, debt_type: e.target.value })}
                  >
                    <option value="home_loan">Home Loan</option>
                    <option value="personal_loan">Personal Loan</option>
                    <option value="vehicle_loan">Vehicle Loan</option>
                    <option value="credit_card">Credit Card Debt</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Outstanding Principal (₹)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    min="1"
                    placeholder="2500000"
                    value={debtForm.outstanding_amount}
                    onChange={(e) => setDebtForm({ ...debtForm, outstanding_amount: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Interest Rate (%)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="8.5"
                    value={debtForm.interest_rate}
                    onChange={(e) => setDebtForm({ ...debtForm, interest_rate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 block mb-1.5">Monthly EMI (₹)</label>
                  <input
                    className="input font-mono"
                    type="number"
                    min="0"
                    placeholder="22000"
                    value={debtForm.emi_amount}
                    onChange={(e) => setDebtForm({ ...debtForm, emi_amount: e.target.value })}
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary w-full" disabled={addDebtMut.isPending}>
                {addDebtMut.isPending ? 'Saving...' : 'Save Liability'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Properties Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Properties</h3>
          <span className="text-xs font-mono text-zinc-500">{propList.length} assets</span>
        </div>
        <div className="p-0">
          {propList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th>City</th>
                    <th className="text-right">Current Value</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {propList.map((p: any) => (
                    <tr key={p.id}>
                      <td className="font-medium text-white">{p.name}</td>
                      <td className="capitalize text-zinc-400">{p.property_type}</td>
                      <td className="text-zinc-400">{p.city}</td>
                      <td className="text-right font-mono text-emerald-400 tabular-nums">
                        ₹{Number(p.current_value || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="text-right">
                        <HoldToConfirmButton
                          iconOnly
                          onConfirm={() => deletePropertyMut.mutate(p.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Building2}
              title="No properties added yet"
              description="Add real estate holdings to track your property equity in your net worth."
              actionLabel="Add Property"
              onAction={() => setActiveForm('property')}
            />
          )}
        </div>
      </div>

      {/* Crypto Wallets Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Crypto Wallets</h3>
          <span className="text-xs font-mono text-zinc-500">{cryptoList.length} wallets</span>
        </div>
        <div className="p-0">
          {cryptoList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Blockchain</th>
                    <th className="text-right">Balance</th>
                    <th className="text-right">USD Value</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cryptoList.map((w: any) => (
                    <tr key={w.id}>
                      <td className="font-medium text-white">{w.name}</td>
                      <td className="capitalize text-zinc-400">{w.blockchain}</td>
                      <td className="text-right font-mono text-zinc-200 tabular-nums">{w.balance}</td>
                      <td className="text-right font-mono text-emerald-400 tabular-nums">
                        ${Number(w.balance_usd || 0).toLocaleString()}
                      </td>
                      <td className="text-right">
                        <HoldToConfirmButton
                          iconOnly
                          onConfirm={() => deleteCryptoMut.mutate(w.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={Coins}
              title="No crypto wallets added yet"
              description="Connect or log your digital asset wallets to include them in total assets."
              actionLabel="Add Crypto Wallet"
              onAction={() => setActiveForm('crypto')}
            />
          )}
        </div>
      </div>

      {/* Debts Table */}
      <div className="card">
        <div className="card-header">
          <h3 className="text-sm font-semibold text-white">Debts &amp; Liabilities</h3>
          <span className="text-xs font-mono text-zinc-500">{debtList.length} liabilities</span>
        </div>
        <div className="p-0">
          {debtList.length > 0 ? (
            <div className="table-container rounded-none border-0">
              <table className="table text-xs">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th className="text-right">Outstanding</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {debtList.map((d: any) => (
                    <tr key={d.id}>
                      <td className="font-medium text-white">{d.name}</td>
                      <td className="capitalize text-zinc-400">
                        {String(d.debt_type || '').replace(/_/g, ' ')}
                      </td>
                      <td className="text-right font-mono text-rose-400 tabular-nums">
                        ₹{Number(d.outstanding_amount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="text-right font-mono text-zinc-400">{d.interest_rate}%</td>
                      <td className="text-right">
                        <HoldToConfirmButton
                          iconOnly
                          onConfirm={() => deleteDebtMut.mutate(d.id)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={CreditCard}
              title="No liabilities added yet"
              description="Record loans or credit balances to get an accurate net worth calculation."
              actionLabel="Add Liability"
              onAction={() => setActiveForm('debt')}
            />
          )}
        </div>
      </div>
    </div>
  )
}

export default NetWorth
