import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Banknote, BriefcaseBusiness , Building2, CalendarDays, Check, ChevronDown,
  CircleDollarSign, Edit3, Filter, Laptop, Pause, Plus, RefreshCw, Search,
  Tag, TrendingUp, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createIncomeEntry, createIncomeSource, deleteIncomeEntry, getIncomeOverview,
  setIncomeSourceActive, updateIncomeEntry, updateIncomeSource,
} from '../services/incomeService'
import type {
  IncomeEntry, IncomeEntryInput, IncomeOverview, IncomeSource, IncomeSourceInput, IncomeSourceType,
} from '../types/income.types'

const SOURCE_TYPES: { value: IncomeSourceType; label: string }[] = [
  { value: 'employment', label: 'Employment' },
  { value: 'contract', label: 'Contract' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'business', label: 'Business' },
  { value: 'investment', label: 'Investment' },
  { value: 'other', label: 'Other' },
]
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY']
const today = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const currencyMoney = (value: number, currency = 'PHP') => {
  try {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`
  }
}
const peso = (value: number) => currencyMoney(value, 'PHP')
const monthTitle = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(`${value}-01T00:00:00`))
const dateTitle = (value: string) => new Intl.DateTimeFormat('en-PH', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
const sourceTypeLabel = (value: string) => SOURCE_TYPES.find(type => type.value === value)?.label ?? 'Other'
const sourceIcon = (value: string) => {
  if (value === 'employment') return BriefcaseBusiness
  if (value === 'contract' || value === 'freelance') return Laptop
  if (value === 'business') return Building2
  if (value === 'investment') return TrendingUp
  return Wallet
}

interface EntryFormState {
  incomeSourceId: string
  amount: string
  currency: string
  exchangeRateToPhp: string
  receivedDate: string
  description: string
  referenceNumber: string
}
interface SourceFormState {
  name: string
  sourceType: IncomeSourceType
  currency: string
  expectedMonthlyAmount: string
  isRecurring: boolean
  notes: string
}
const emptyEntryForm = (): EntryFormState => ({
  incomeSourceId: '', amount: '', currency: 'PHP', exchangeRateToPhp: '1',
  receivedDate: today(), description: '', referenceNumber: '',
})
const emptySourceForm = (): SourceFormState => ({
  name: '', sourceType: 'employment', currency: 'PHP',
  expectedMonthlyAmount: '0', isRecurring: true, notes: '',
})

function MetricCard({ title, value, helper, tone, icon }: {
  title: string; value: string; helper: string; tone: string; icon: ReactNode
}) {
  return <article className="income-metric panel">
    <div className="income-metric-top"><span className={`income-metric-icon ${tone}`}>{icon}</span><span className="income-metric-period">THIS MONTH</span></div>
    <p>{title}</p><strong>{value}</strong><small>{helper}</small>
  </article>
}

export function IncomePage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<IncomeOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState<'transactions' | 'sources'>('transactions')
  const [search, setSearch] = useState('')
  const [sourceFilter, setSourceFilter] = useState('all')
  const [showInactive, setShowInactive] = useState(false)

  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<IncomeEntry | null>(null)
  const [entryForm, setEntryForm] = useState<EntryFormState>(emptyEntryForm)
  const [entrySaving, setEntrySaving] = useState(false)
  const [entryError, setEntryError] = useState('')

  const [sourceModalOpen, setSourceModalOpen] = useState(false)
  const [editingSource, setEditingSource] = useState<IncomeSource | null>(null)
  const [sourceForm, setSourceForm] = useState<SourceFormState>(emptySourceForm)
  const [sourceSaving, setSourceSaving] = useState(false)
  const [sourceError, setSourceError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      setData(await getIncomeOverview(selectedMonth))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to load income data.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [selectedMonth])

  useEffect(() => { void load() }, [load, refreshKey])

  const monthEntries = useMemo(() => {
    const rows = (data?.entries ?? []).filter(entry => entry.received_date.slice(0, 7) === selectedMonth)
    const term = search.trim().toLowerCase()
    return rows.filter(entry => {
      const matchesSource = sourceFilter === 'all' || entry.income_source_id === sourceFilter
      const haystack = [entry.source?.name, entry.description, entry.reference_number, entry.currency].filter(Boolean).join(' ').toLowerCase()
      return matchesSource && (!term || haystack.includes(term))
    })
  }, [data, search, selectedMonth, sourceFilter])

  const visibleSources = useMemo(() => (data?.sources ?? []).filter(source =>
    showInactive || source.is_active,
  ).filter(source => {
    const term = search.trim().toLowerCase()
    return !term || source.name.toLowerCase().includes(term) || sourceTypeLabel(source.source_type).toLowerCase().includes(term)
  }), [data, search, showInactive])

  const openNewEntry = () => {
    setEditingEntry(null)
    setEntryForm(emptyEntryForm())
    setEntryError('')
    setMutationError('')
    setEntryModalOpen(true)
  }
  const openEditEntry = (entry: IncomeEntry) => {
    setEditingEntry(entry)
    setEntryForm({
      incomeSourceId: entry.income_source_id ?? '',
      amount: String(entry.amount),
      currency: entry.currency,
      exchangeRateToPhp: String(entry.exchange_rate_to_php),
      receivedDate: entry.received_date,
      description: entry.description ?? '',
      referenceNumber: entry.reference_number ?? '',
    })
    setEntryError('')
    setMutationError('')
    setEntryModalOpen(true)
  }
  const openNewSource = () => {
    setEditingSource(null)
    setSourceForm(emptySourceForm())
    setSourceError('')
    setMutationError('')
    setSourceModalOpen(true)
  }
  const openEditSource = (source: IncomeSource) => {
    setEditingSource(source)
    setSourceForm({
      name: source.name,
      sourceType: source.source_type,
      currency: source.currency,
      expectedMonthlyAmount: String(source.expected_monthly_amount),
      isRecurring: source.is_recurring,
      notes: source.notes ?? '',
    })
    setSourceError('')
    setMutationError('')
    setSourceModalOpen(true)
  }

  const handleEntrySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setEntryError('')
    setEntrySaving(true)
    const input: IncomeEntryInput = {
      incomeSourceId: entryForm.incomeSourceId || null,
      amount: Number(entryForm.amount),
      currency: entryForm.currency,
      exchangeRateToPhp: Number(entryForm.exchangeRateToPhp),
      receivedDate: entryForm.receivedDate,
      description: entryForm.description,
      referenceNumber: entryForm.referenceNumber,
    }
    try {
      if (editingEntry) await updateIncomeEntry(editingEntry.id, input)
      else await createIncomeEntry(input)
      setEntryModalOpen(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setEntryError(cause instanceof Error ? cause.message : 'Unable to save income entry.')
    } finally {
      setEntrySaving(false)
    }
  }

  const handleSourceSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSourceError('')
    setSourceSaving(true)
    const input: IncomeSourceInput = {
      name: sourceForm.name,
      sourceType: sourceForm.sourceType,
      currency: sourceForm.currency,
      expectedMonthlyAmount: Number(sourceForm.expectedMonthlyAmount),
      isRecurring: sourceForm.isRecurring,
      notes: sourceForm.notes,
    }
    try {
      if (editingSource) await updateIncomeSource(editingSource.id, input)
      else await createIncomeSource(input)
      setSourceModalOpen(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setSourceError(cause instanceof Error ? cause.message : 'Unable to save income source.')
    } finally {
      setSourceSaving(false)
    }
  }

  const handleDeleteEntry = async (entry: IncomeEntry) => {
    const label = entry.source?.name ?? entry.description ?? 'this income entry'
    if (!window.confirm(`Delete ${label} dated ${dateTitle(entry.received_date)}? This cannot be undone.`)) return
    setMutationError('')
    try {
      await deleteIncomeEntry(entry.id)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to delete income entry.')
    }
  }

  const toggleSource = async (source: IncomeSource) => {
    setMutationError('')
    try {
      await setIncomeSourceActive(source.id, !source.is_active)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to update income source.')
    }
  }

  const setSourceForEntry = (sourceId: string) => {
    const source = data?.sources.find(item => item.id === sourceId)
    setEntryForm(current => ({
      ...current,
      incomeSourceId: sourceId,
      currency: source?.currency ?? current.currency,
      exchangeRateToPhp: source?.currency === 'PHP' ? '1' : source ? '' : current.exchangeRateToPhp,
    }))
  }


  return <div className="page-content income-page">
    <div className="page-heading income-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Income</h1><p className="page-description">Know where your money comes from. Track every payment in one place.</p></div>
      <div className="income-heading-actions">
        <button className="button button-secondary income-refresh" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-secondary" onClick={openNewSource}><Tag size={15}/> Add source</button>
        <button className="button button-primary" onClick={openNewEntry}><Plus size={16}/> Record income</button>
      </div>
    </div>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss error"><X size={14}/></button></div>}

    <section className="income-metric-grid">
      <MetricCard title="Income received" value={loading ? '—' : peso(data?.monthTotalPhp ?? 0)} helper={monthTitle(selectedMonth)} tone="income-blue" icon={<CircleDollarSign size={19}/>}/>
      <MetricCard title="Transactions" value={loading ? '—' : String(data?.transactionCount ?? 0)} helper="Payments recorded this month" tone="income-violet" icon={<Banknote size={19}/>}/>
      <MetricCard title="Active sources" value={loading ? '—' : String(data?.activeSourceCount ?? 0)} helper="Income streams being tracked" tone="income-green" icon={<Wallet size={19}/>}/>
      <MetricCard title="Average payment" value={loading ? '—' : peso(data?.averageEntryPhp ?? 0)} helper="Per recorded transaction" tone="income-orange" icon={<TrendingUp size={19}/>}/>
    </section>

    <section className="income-analytics-grid">
      <article className="panel income-chart-panel">
        <div className="income-panel-heading"><div><h2>Income trend</h2><p>Actual income received over the last six months</p></div><span className="income-period-chip"><CalendarDays size={12}/>{monthTitle(selectedMonth)}</span></div>
        <div className="income-chart-legend"><span><i/> Received income</span><span className="chart-total">{loading ? '—' : peso(data?.monthTotalPhp ?? 0)}</span></div>
        <div className="income-chart-wrap">
          {loading ? <div className="income-empty-loading"><span className="loading-spinner"/>Loading income trend...</div> : <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.monthlyTrend ?? []} margin={{ top: 9, right: 8, left: -12, bottom: 0 }}>
              <defs><linearGradient id="incomeAreaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2878e8" stopOpacity={.23}/><stop offset="95%" stopColor="#2878e8" stopOpacity={.015}/></linearGradient></defs>
              <CartesianGrid stroke="#edf1f6" strokeDasharray="3 5" vertical={false}/>
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#8e9aac', fontSize: 10 }} dy={9}/>
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#9aa5b4', fontSize: 9 }} tickFormatter={value => value >= 1000 ? `₱${Math.round(value / 1000)}k` : `₱${value}`} width={51}/>
              <Tooltip contentStyle={{ border: '1px solid #e8edf4', borderRadius: 11, boxShadow: '0 8px 25px #1c2f4a12', fontSize: 11 }} formatter={value => [peso(Number(value)), 'Received income']} labelStyle={{ color: '#34445a', fontWeight: 700, marginBottom: 4 }}/>
              <Area type="monotone" dataKey="total" stroke="#2878e8" strokeWidth={2.6} fill="url(#incomeAreaFill)" activeDot={{ r: 5, strokeWidth: 0 }} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>}
        </div>
        <div className="income-chart-footnote"><span>Hover over the chart to inspect monthly totals</span><span>PHP equivalent</span></div>
      </article>

      <article className="panel income-source-summary">
        <div className="income-panel-heading"><div><h2>Income by source</h2><p>Where this month's income came from</p></div><button className="link-action" onClick={() => setActiveTab('sources')}>Manage sources <ChevronDown size={13}/></button></div>
        {loading ? <div className="income-empty-loading">Loading sources...</div> : data?.sourceSummary.length ? <div className="income-source-breakdown">
          {data.sourceSummary.slice(0, 5).map((item, index) => {
            const share = data.monthTotalPhp > 0 ? item.totalPhp / data.monthTotalPhp * 100 : 0
            const palette = ['#2878e8', '#20a17c', '#e5a34d', '#8c75d4', '#df7d80']
            return <div className="income-source-breakdown-item" key={item.sourceId ?? 'unassigned'}>
              <div className="income-source-breakdown-top"><span><i style={{ background: palette[index % palette.length] }}/>{item.name}</span><strong>{peso(item.totalPhp)}</strong></div>
              <div className="income-share-track"><span style={{ width: `${share}%`, background: palette[index % palette.length] }}/></div>
              <div className="income-share-foot"><span>{item.transactions} {item.transactions === 1 ? 'payment' : 'payments'}</span><span>{share.toFixed(1)}%</span></div>
            </div>
          })}
        </div> : <div className="income-source-empty"><span><Wallet size={20}/></span><strong>No source activity yet</strong><p>Record income and assign it to a source to see the breakdown.</p><button className="link-action" onClick={openNewEntry}>Record income <Plus size={13}/></button></div>}
      </article>
    </section>

    <section className="panel income-records-panel">
      <div className="income-records-header">
        <div><h2>Income records</h2><p>Review payments and manage your income streams for {monthTitle(selectedMonth)}.</p></div>
        <div className="income-view-tabs" role="tablist" aria-label="Income views">
          <button role="tab" aria-selected={activeTab === 'transactions'} className={activeTab === 'transactions' ? 'active' : ''} onClick={() => { setActiveTab('transactions'); setSearch('') }}><Banknote size={14}/> Transactions</button>
          <button role="tab" aria-selected={activeTab === 'sources'} className={activeTab === 'sources' ? 'active' : ''} onClick={() => { setActiveTab('sources'); setSearch('') }}><Tag size={14}/> Sources <span>{data?.sources.length ?? 0}</span></button>
        </div>
      </div>

      <div className="income-toolbar">
        <label className="income-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={activeTab === 'transactions' ? 'Search description, source or reference...' : 'Search income sources...'}/>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={13}/></button>}</label>
        {activeTab === 'transactions' ? <label className="income-filter"><Filter size={14}/><select value={sourceFilter} onChange={event => setSourceFilter(event.target.value)}><option value="all">All sources</option>{(data?.sources ?? []).map(source => <option value={source.id} key={source.id}>{source.name}</option>)}</select><ChevronDown size={13}/></label> : <label className="income-toggle-filter"><input type="checkbox" checked={showInactive} onChange={event => setShowInactive(event.target.checked)}/> Show inactive</label>}
      </div>

      {activeTab === 'transactions' ? <div className="income-table-wrap">
        <table className="income-table">
          <thead><tr><th>Received on</th><th>Income source</th><th>Description</th><th>Amount</th><th>PHP equivalent</th><th aria-label="Actions"/></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={6}><div className="income-table-empty">Loading income records...</div></td></tr> : monthEntries.length ? monthEntries.map(entry => <tr key={entry.id}>
              <td><span className="income-date-cell"><CalendarDays size={13}/>{dateTitle(entry.received_date)}</span></td>
              <td><span className="income-source-cell"><span className="income-source-avatar"><Wallet size={14}/></span><span><strong>{entry.source?.name ?? 'Unassigned'}</strong><small>{sourceTypeLabel(entry.source?.source_type ?? 'other')}</small></span></span></td>
              <td><span className="income-description-cell">{entry.description || entry.reference_number || '—'}</span>{entry.reference_number && entry.description && <small className="income-reference">Ref: {entry.reference_number}</small>}</td>
              <td><strong className="income-amount-cell">{currencyMoney(entry.amount, entry.currency)}</strong></td>
              <td><span className="income-php-cell">{peso(Number(entry.amount_php ?? 0))}</span></td>
              <td><div className="income-row-actions"><button onClick={() => openEditEntry(entry)} title="Edit income" aria-label="Edit income"><Edit3 size={14}/></button><button onClick={() => void handleDeleteEntry(entry)} title="Delete income" aria-label="Delete income"><X size={15}/></button></div></td>
            </tr>) : <tr><td colSpan={6}><div className="income-table-empty"><span><Banknote size={22}/></span><strong>No income records found</strong><p>{search || sourceFilter !== 'all' ? 'Try changing your search or filters.' : `No payments have been recorded for ${monthTitle(selectedMonth)}.`}</p><button className="link-action" onClick={openNewEntry}>Record your first income <Plus size={13}/></button></div></td></tr>}
          </tbody>
        </table>
      </div> : <div className="income-sources-table-wrap">
        <table className="income-table income-sources-table">
          <thead><tr><th>Source</th><th>Type</th><th>Expected monthly</th><th>Currency</th><th>Frequency</th><th>Status</th><th aria-label="Actions"/></tr></thead>
          <tbody>
            {loading ? <tr><td colSpan={7}><div className="income-table-empty">Loading income sources...</div></td></tr> : visibleSources.length ? visibleSources.map(source => {
              const Icon = sourceIcon(source.source_type)
              return <tr key={source.id}>
                <td><span className="income-source-cell"><span className="income-source-avatar"><Icon size={14}/></span><span><strong>{source.name}</strong><small>{source.notes || 'Income stream'}</small></span></span></td>
                <td>{sourceTypeLabel(source.source_type)}</td>
                <td><strong>{currencyMoney(source.expected_monthly_amount, source.currency)}</strong></td>
                <td><span className="income-currency-pill">{source.currency}</span></td>
                <td>{source.is_recurring ? 'Recurring' : 'Variable'}</td>
                <td><span className={`income-status-pill ${source.is_active ? 'is-active' : 'is-inactive'}`}>{source.is_active ? 'Active' : 'Inactive'}</span></td>
                <td><div className="income-row-actions"><button onClick={() => openEditSource(source)} title="Edit source" aria-label="Edit source"><Edit3 size={14}/></button><button onClick={() => void toggleSource(source)} title={source.is_active ? 'Deactivate source' : 'Activate source'} aria-label={source.is_active ? 'Deactivate source' : 'Activate source'}>{source.is_active ? <Pause size={14}/> : <Check size={14}/>}</button></div></td>
              </tr>
            }) : <tr><td colSpan={7}><div className="income-table-empty"><span><Tag size={22}/></span><strong>No income sources yet</strong><p>Create sources such as salary, freelance work, business or investments.</p><button className="link-action" onClick={openNewSource}>Add your first source <Plus size={13}/></button></div></td></tr>}
          </tbody>
        </table>
      </div>}
      <div className="income-table-footer"><span>{activeTab === 'transactions' ? `${monthEntries.length} record(s) shown` : `${visibleSources.length} source(s) shown`}</span><span>Amounts converted to PHP using the exchange rate saved with each entry.</span></div>
    </section>

    {entryModalOpen && <div className="income-modal-overlay">
      <section className="income-modal" role="dialog" aria-modal="true" aria-labelledby="income-entry-title">
        <div className="income-modal-heading"><div><p className="eyebrow">{editingEntry ? 'UPDATE LEDGER' : 'INCOME LEDGER'}</p><h2 id="income-entry-title">{editingEntry ? 'Edit income' : 'Record income'}</h2><p>Add a payment received to your income ledger.</p></div><button className="icon-button" onClick={() => setEntryModalOpen(false)} aria-label="Close"><X size={18}/></button></div>
        <form className="income-form" onSubmit={event => void handleEntrySubmit(event)}>
          <label>Income source<select value={entryForm.incomeSourceId} onChange={event => setSourceForEntry(event.target.value)}><option value="">Unassigned income</option>{(data?.sources ?? []).filter(source => source.is_active || source.id === entryForm.incomeSourceId).map(source => <option value={source.id} key={source.id}>{source.name} {source.is_active ? '' : '(Inactive)'}</option>)}</select></label>
          <div className="income-form-grid">
            <label>Amount received<input type="number" min="0.01" step="0.01" value={entryForm.amount} onChange={event => setEntryForm(current => ({ ...current, amount: event.target.value }))} placeholder="0.00" required/></label>
            <label>Currency<select value={entryForm.currency} onChange={event => setEntryForm(current => ({ ...current, currency: event.target.value, exchangeRateToPhp: event.target.value === 'PHP' ? '1' : '' }))}>{CURRENCIES.map(currency => <option key={currency} value={currency}>{currency}</option>)}</select></label>
          </div>
          <div className="income-form-grid">
            <label>Date received<input type="date" value={entryForm.receivedDate} onChange={event => setEntryForm(current => ({ ...current, receivedDate: event.target.value }))} required/></label>
            <label>Exchange rate to PHP<input type="number" min="0.000001" step="0.000001" value={entryForm.exchangeRateToPhp} onChange={event => setEntryForm(current => ({ ...current, exchangeRateToPhp: event.target.value }))} required disabled={entryForm.currency === 'PHP'} /></label>
          </div>
          {entryForm.currency !== 'PHP' && <p className="income-fx-note">Enter the rate used on the payment date. The PHP equivalent is calculated and stored by Supabase.</p>}
          <label>Description<input value={entryForm.description} onChange={event => setEntryForm(current => ({ ...current, description: event.target.value }))} placeholder="e.g. December salary, project milestone"/></label>
          <label>Reference number <span className="optional-label">Optional</span><input value={entryForm.referenceNumber} onChange={event => setEntryForm(current => ({ ...current, referenceNumber: event.target.value }))} placeholder="Bank reference, invoice or transaction ID"/></label>
          {entryError && <p className="income-form-error" role="alert">{entryError}</p>}
          <div className="income-modal-actions"><button type="button" className="button button-secondary" onClick={() => setEntryModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={entrySaving}>{entrySaving ? 'Saving...' : <><Check size={14}/> {editingEntry ? 'Save changes' : 'Save income'}</>}</button></div>
        </form>
      </section>
    </div>}

    {sourceModalOpen && <div className="income-modal-overlay">
      <section className="income-modal" role="dialog" aria-modal="true" aria-labelledby="income-source-title">
        <div className="income-modal-heading"><div><p className="eyebrow">INCOME STREAMS</p><h2 id="income-source-title">{editingSource ? 'Edit income source' : 'Add income source'}</h2><p>Define where you regularly or occasionally receive money.</p></div><button className="icon-button" onClick={() => setSourceModalOpen(false)} aria-label="Close"><X size={18}/></button></div>
        <form className="income-form" onSubmit={event => void handleSourceSubmit(event)}>
          <label>Source name<input value={sourceForm.name} onChange={event => setSourceForm(current => ({ ...current, name: event.target.value }))} placeholder="e.g. Primary employment" required maxLength={100}/></label>
          <div className="income-form-grid">
            <label>Source type<select value={sourceForm.sourceType} onChange={event => setSourceForm(current => ({ ...current, sourceType: event.target.value as IncomeSourceType }))}>{SOURCE_TYPES.map(type => <option value={type.value} key={type.value}>{type.label}</option>)}</select></label>
            <label>Currency<select value={sourceForm.currency} onChange={event => setSourceForm(current => ({ ...current, currency: event.target.value }))}>{CURRENCIES.map(currency => <option key={currency} value={currency}>{currency}</option>)}</select></label>
          </div>
          <div className="income-form-grid">
            <label>Expected monthly amount<input type="number" min="0" step="0.01" value={sourceForm.expectedMonthlyAmount} onChange={event => setSourceForm(current => ({ ...current, expectedMonthlyAmount: event.target.value }))} required/></label>
            <label className="income-checkbox-label"><input type="checkbox" checked={sourceForm.isRecurring} onChange={event => setSourceForm(current => ({ ...current, isRecurring: event.target.checked }))}/> Recurring income</label>
          </div>
          <label>Notes <span className="optional-label">Optional</span><textarea rows={3} value={sourceForm.notes} onChange={event => setSourceForm(current => ({ ...current, notes: event.target.value }))} placeholder="Add any details about this income stream"/></label>
          {sourceError && <p className="income-form-error" role="alert">{sourceError}</p>}
          <div className="income-modal-actions"><button type="button" className="button button-secondary" onClick={() => setSourceModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={sourceSaving}>{sourceSaving ? 'Saving...' : <><Check size={14}/> {editingSource ? 'Save changes' : 'Create source'}</>}</button></div>
        </form>
      </section>
    </div>}
  </div>
}
