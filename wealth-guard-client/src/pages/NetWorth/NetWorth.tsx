import { useState } from 'react'
import { useAuth } from '@context/AuthContext'
import { useQuery, useMutation } from '@tanstack/react-query'
import { LoadingSpinner } from '@components/common/LoadingSpinner'
import { api } from '@services/api'

export function NetWorth() {
  const { user } = useAuth()
  const [activeForm, setActiveForm] = useState<'property' | 'crypto' | 'debt' | null>(null)

  // Form states
  const [propForm, setPropForm] = useState({ name: '', type: 'residential', city: 'Mumbai', state: 'Maharashtra', purchase_value: '', current_value: '' })
  const [cryptoForm, setCryptoForm] = useState({ name: '', type: 'hot_wallet', blockchain: 'bitcoin', balance: '', balance_usd: '' })
  const [debtForm, setDebtForm] = useState({ name: '', type: 'home_loan', outstanding_amount: '', interest_rate: '', emi_amount: '' })

  const [msg, setMsg] = useState('')

  // Queries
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

  // Mutations
  const addPropertyMut = useMutation({
    mutationFn: (data: any) => api.createProperty(data),
    onSuccess: () => {
      refetchProperties()
      refetchNetWorth()
      setActiveForm(null)
      setMsg('Property added!')
    },
  })

  const addCryptoMut = useMutation({
    mutationFn: (data: any) => api.createCryptoWallet(data),
    onSuccess: () => {
      refetchCrypto()
      refetchNetWorth()
      setActiveForm(null)
      setMsg('Crypto wallet added!')
    },
  })

  const addDebtMut = useMutation({
    mutationFn: (data: any) => api.createDebt(data),
    onSuccess: () => {
      refetchDebts()
      refetchNetWorth()
      setActiveForm(null)
      setMsg('Debt liability added!')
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

  const isLoading = netWorthLoading || propertiesLoading || cryptoLoading || debtsLoading

  if (isLoading) {
    return <LoadingSpinner fullScreen />
  }

  const summary = {
    total_assets: netWorth?.total_assets || 0,
    total_liabilities: netWorth?.total_liabilities || 0,
    net_worth: netWorth?.net_worth || 0,
  }

  return (
    <div className="space-y-6 bg-[#090B10]">
      {msg && (
        <div className="p-3 rounded-xl rounded-ltr-none border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 text-xs flex items-center gap-3 animate-fade-in">
          <span className="font-medium">{msg}</span>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-4">
            <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Total Assets</h3>
          </div>
          <div className="card-body px-5 py-3">
            <p className="stat-value text-emerald-400 font-black">{summary.total_assets.toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>

        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-4">
            <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Total Liabilities</h3>
          </div>
          <div className="card-body px-5 py-3">
            <p className="stat-value text-rose-400 font-black">{summary.total_liabilities.toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>

        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-4">
            <h3 className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Total Net Worth</h3>
          </div>
          <div className="card-body px-5 py-3">
            <p className="stat-value text-primary-600 font-black">{summary.net_worth.toLocaleString()}</p>
            <p className="text-xs text-gray-500 font-mono">₹</p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => setActiveForm(activeForm === 'property' ? null : 'property')}
          className="btn btn-primary rounded-xl py-2.5 px-5 flex items-center gap-2 text-sm font-semibold group"
        >
          <span className="text-sky-400">+</span> Add Property Asset
        </button>
        <button
          onClick={() => setActiveForm(activeForm === 'crypto' ? null : 'crypto')}
          className="btn btn-outline rounded-xl py-2.5 px-5 flex items-center gap-2 text-sm font-semibold group text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 hover:border-emerald-500/50"
        >
          <span className="text-emerald-400">+</span> Add Crypto Wallet
        </button>
        <button
          onClick={() => setActiveForm(activeForm === 'debt' ? null : 'debt')}
          className="btn btn-outline rounded-xl py-2.5 px-5 flex items-center gap-2 text-sm font-semibold group text-rose-400 border-rose-500/30 hover:bg-rose-500/10 hover:border-rose-500/50"
        >
          <span className="text-rose-400">+</span> Add Debt / Loan
        </button>
      </div>

      {/* Add Property Form */}
      {activeForm === 'property' && (
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-3">
            <h3 className="text-lg font-medium text-white flex items-center gap-2">
              <span className="text-sky-400">🏠</span> Add Property Asset
            </h3>
          </div>
          <div className="card-body p-4">
            <form onSubmit={(e) => {
              e.preventDefault()
              addPropertyMut.mutate({
                name: propForm.name,
                type: propForm.type,
                address: propForm.city,
                city: propForm.city,
                state: propForm.state,
                purchase_value: parseFloat(propForm.purchase_value || '0'),
                current_value: parseFloat(propForm.current_value || '0'),
                has_loan: false,
              })
            }} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Property Name</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="e.g. 2BHK Apartment" value={propForm.name} onChange={(e) => setPropForm({ ...propForm, name: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Type</label>
                  <select className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" value={propForm.type} onChange={(e) => setPropForm({ ...propForm, type: e.target.value })}>
                    <option value="residential">Residential</option>
                    <option value="commercial">Commercial</option>
                    <option value="land">Land</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Purchase Value (₹)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="5000000" value={propForm.purchase_value} onChange={(e) => setPropForm({ ...propForm, purchase_value: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Current Market Value (₹)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="6500000" value={propForm.current_value} onChange={(e) => setPropForm({ ...propForm, current_value: e.target.value })} required />
                </div>
              </div>
              <button type="submit" className="btn btn-primary rounded-xl py-2.5 w-full flex items-center justify-center disabled:opacity-50" disabled={addPropertyMut.isPending}>
                {addPropertyMut.isPending ? 'Saving...' : 'Save Property'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Crypto Form */}
      {activeForm === 'crypto' && (
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-3">
            <h3 className="text-lg font-medium text-white flex items-center gap-2">
              <span className="text-emerald-400">₿</span> Add Crypto Wallet
            </h3>
          </div>
          <div className="card-body p-4">
            <form onSubmit={(e) => {
              e.preventDefault()
              addCryptoMut.mutate({
                name: cryptoForm.name,
                type: cryptoForm.type,
                blockchain: cryptoForm.blockchain,
                balance: parseFloat(cryptoForm.balance || '0'),
                balance_usd: parseFloat(cryptoForm.balance_usd || '0'),
              })
            }} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Wallet Name</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="e.g. Ledger Cold Wallet" value={cryptoForm.name} onChange={(e) => setCryptoForm({ ...cryptoForm, name: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Blockchain</label>
                  <select className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" value={cryptoForm.blockchain} onChange={(e) => setCryptoForm({ ...cryptoForm, blockchain: e.target.value })}>
                    <option value="bitcoin">Bitcoin (BTC)</option>
                    <option value="ethereum">Ethereum (ETH)</option>
                    <option value="solana">Solana (SOL)</option>
                    <option value="polygon">Polygon (MATIC)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Coin Balance</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" step="0.0001" placeholder="0.5" value={cryptoForm.balance} onChange={(e) => setCryptoForm({ ...cryptoForm, balance: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Value in USD ($)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="30000" value={cryptoForm.balance_usd} onChange={(e) => setCryptoForm({ ...cryptoForm, balance_usd: e.target.value })} required />
                </div>
              </div>
              <button type="submit" className="btn btn-outline rounded-xl py-2.5 w-full flex items-center justify-center text-emerald-400 border-emerald-500/30 disabled:opacity-50 hover:bg-emerald-500/10" disabled={addCryptoMut.isPending}>
                {addCryptoMut.isPending ? 'Saving...' : 'Save Crypto Wallet'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Add Debt Form */}
      {activeForm === 'debt' && (
        <div className="card rounded-xl border border-slate-800/60 shadow-card-glow">
          <div className="card-header border-b border-slate-800/50 px-5 py-3">
            <h3 className="text-lg font-medium text-white flex items-center gap-2">
              <span className="text-rose-400">📉</span> Add Debt / Liability
            </h3>
          </div>
          <div className="card-body p-4">
            <form onSubmit={(e) => {
              e.preventDefault()
              addDebtMut.mutate({
                name: debtForm.name,
                type: debtForm.type,
                outstanding_amount: parseFloat(debtForm.outstanding_amount || '0'),
                interest_rate: parseFloat(debtForm.interest_rate || '0'),
                emi_amount: parseFloat(debtForm.emi_amount || '0'),
                currency: 'INR',
              })
            }} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Debt / Loan Name</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" placeholder="e.g. HDFC Home Loan" value={debtForm.name} onChange={(e) => setDebtForm({ ...debtForm, name: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Type</label>
                  <select className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" value={debtForm.type} onChange={(e) => setDebtForm({ ...debtForm, type: e.target.value })}>
                    <option value="home_loan">Home Loan</option>
                    <option value="personal_loan">Personal Loan</option>
                    <option value="vehicle_loan">Vehicle Loan</option>
                    <option value="credit_card">Credit Card Debt</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Outstanding Principal (₹)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="2500000" value={debtForm.outstanding_amount} onChange={(e) => setDebtForm({ ...debtForm, outstanding_amount: e.target.value })} required />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Interest Rate (%)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" step="0.1" placeholder="8.5" value={debtForm.interest_rate} onChange={(e) => setDebtForm({ ...debtForm, interest_rate: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Monthly EMI (₹)</label>
                  <input className="input w-full mt-1 rounded-xl border border-slate-800 bg-[#0A0D14] text-slate-100 placeholder-slate-500" type="number" placeholder="22000" value={debtForm.emi_amount} onChange={(e) => setDebtForm({ ...debtForm, emi_amount: e.target.value })} />
                </div>
              </div>
              <button type="submit" className="btn btn-outline rounded-xl py-2.5 w-full flex items-center justify-center text-rose-400 border-rose-500/30 disabled:opacity-50 hover:bg-rose-500/10" disabled={addDebtMut.isPending}>
                {addDebtMut.isPending ? 'Saving...' : 'Save Liability'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Properties Table */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">Properties</h3>
        </div>
        <div className="card-body p-4 pt-0">
          {properties && properties.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs">
                <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                  <tr>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Property Name</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Type</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Location</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Current Market Value</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {properties.map((p: any, i: number) => (
                    <tr key={i}>
                      <td className="font-medium text-slate-100 px-4 py-3">{p.name}</td>
                      <td><span className="text-[9px] px-2 py-1 rounded font-semibold bg-emerald-500/20 text-emerald-400 uppercase tracking-wider">{p.type}</span></td>
                      <td className="text-slate-300 px-4 py-3">{p.city || 'India'}</td>
                      <td className="font-medium text-emerald-400 px-4 py-3 font-mono">₹{p.current_value?.toLocaleString()}</td>
                      <td>
                        <button onClick={() => deletePropertyMut.mutate(p.id)} className="text-xs text-sky-400 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-4">No properties added yet.</p>
          )}
        </div>
      </div>

      {/* Crypto Wallets Table */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">Crypto Wallets</h3>
        </div>
        <div className="card-body p-4 pt-0">
          {cryptoWallets && cryptoWallets.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs">
                <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                  <tr>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Wallet Name</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Blockchain</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Balance</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">USD Value</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {cryptoWallets.map((c: any, i: number) => (
                    <tr key={i}>
                      <td className="font-medium text-slate-100 px-4 py-3">{c.name}</td>
                      <td><span className="text-[9px] px-2 py-1 rounded font-semibold bg-emerald-500/20 text-emerald-400 uppercase tracking-wider">{c.blockchain}</span></td>
                      <td className="text-slate-300 px-4 py-3 font-mono">{c.balance}</td>
                      <td className="font-medium text-emerald-400 px-4 py-3 font-mono">${c.balance_usd?.toLocaleString()}</td>
                      <td>
                        <button onClick={() => deleteCryptoMut.mutate(c.id)} className="text-xs text-sky-400 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-4">No crypto wallets added yet.</p>
          )}
        </div>
      </div>

      {/* Debts Table */}
      <div className="card rounded-xl border border-slate-800/60">
        <div className="card-header border-b border-slate-800/50 px-5 py-4">
          <h3 className="text-lg font-medium text-white">Debts & Liabilities</h3>
        </div>
        <div className="card-body p-4 pt-0">
          {debts && debts.length > 0 ? (
            <div className="table-container overflow-x-auto rounded-xl bg-[#121620]/50">
              <table className="table text-xs">
                <thead className="border-b border-slate-800/50 bg-[#121620]/60">
                  <tr>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Debt Name</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Type</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Outstanding Principal</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Interest Rate</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Monthly EMI</th>
                    <th className="text-[10px] uppercase tracking-wider px-4 py-3 font-medium text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {debts.map((d: any, i: number) => (
                    <tr key={i}>
                      <td className="font-medium text-slate-100 px-4 py-3">{d.name}</td>
                      <td><span className="text-[9px] px-2 py-1 rounded font-semibold bg-rose-500/20 text-rose-400 uppercase tracking-wider">{d.type}</span></td>
                      <td className="font-medium text-rose-400 px-4 py-3 font-mono">₹{d.outstanding_amount?.toLocaleString()}</td>
                      <td className="text-slate-300 px-4 py-3">{d.interest_rate}%</td>
                      <td className="text-slate-300 px-4 py-3 font-mono">₹{d.emi_amount?.toLocaleString() || 'N/A'}</td>
                      <td>
                        <button onClick={() => deleteDebtMut.mutate(d.id)} className="text-xs text-sky-400 hover:underline">Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-4">No debts or liabilities added yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default NetWorth