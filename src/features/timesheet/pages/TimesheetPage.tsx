import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  CalendarDays, CheckCircle2, Clock3, Edit3, FileClock, Plus, RefreshCw,
  Search, Trash2, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createTimesheetEntry, deleteTimesheetEntry, getTimesheetOverview, updateTimesheetEntry,
} from '../services/timesheetService'
import type {
  TimesheetEntry, TimesheetEntryInput, TimesheetOverview, TimesheetStatus,
} from '../types/timesheet.types'
import './TimesheetPage.css'

const STATUS_OPTIONS: { value: TimesheetStatus; label: string }[] = [
  { value: 'work', label: 'Work day' },
  { value: 'leave', label: 'Leave' },
  { value: 'restday', label: 'Rest day' },
]
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY']
const today = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
const dateForMonth = (month: string) => month === today().slice(0, 7) ? today() : month + '-01'
const lastDateOfMonth = (month: string) => {
  const parts = month.split('-').map(Number)
  return [parts[0], String(parts[1]).padStart(2, '0'), String(new Date(parts[0], parts[1], 0).getDate()).padStart(2, '0')].join('-')
}
const monthTitle = (month: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00'))
const dateTitle = (value: string) => new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value + 'T00:00:00'))
const peso = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(value)
const currencyMoney = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return currency + ' ' + value.toLocaleString('en-PH', { maximumFractionDigits: 2 }) }
}
const statusLabel = (status: string) => STATUS_OPTIONS.find(item => item.value === status)?.label ?? status
const hoursLabel = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  return hours + 'h' + (remaining ? ' ' + remaining + 'm' : '')
}
interface FormState {
  workDate: string
  status: TimesheetStatus
  hours: string
  hourlyRate: string
  rateCurrency: string
  exchangeRateToPhp: string
  notes: string
}
const emptyForm = (month: string): FormState => ({
  workDate: dateForMonth(month), status: 'work', hours: '8', hourlyRate: '0',
  rateCurrency: 'PHP', exchangeRateToPhp: '1', notes: '',
})
function MetricCard({ title, helper, tone, icon, children }: {
  title: string; helper: string; tone: string; icon: ReactNode; children: ReactNode
}) {
  return <article className="timesheet-metric panel">
    <div className="timesheet-metric-top"><span className={'timesheet-metric-icon ' + tone}>{icon}</span><span className="timesheet-metric-period">SELECTED MONTH</span></div>
    <p>{title}</p>{children}<small>{helper}</small>
  </article>
}
function ModalShell({ title, description, onClose, children }: {
  title: string; description: string; onClose: () => void; children: ReactNode
}) {
  return <div className="timesheet-modal-overlay" role="presentation">
    <section className="timesheet-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="timesheet-modal-heading"><div><h2>{title}</h2><p>{description}</p></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17}/></button>
      </div>
      {children}
    </section>
  </div>
}

export function TimesheetPage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<TimesheetOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimesheetEntry | null>(null)
  const [form, setForm] = useState<FormState>(() => emptyForm(selectedMonth))
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try { setData(await getTimesheetOverview(selectedMonth)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load timesheet records.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [selectedMonth])
  useEffect(() => { void load() }, [load, refreshKey])

  const visibleEntries = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.entries ?? []).filter(entry => {
      const matchesStatus = statusFilter === 'all' || entry.status === statusFilter
      const haystack = [entry.work_date, entry.status, entry.notes, entry.rate_currency].filter(Boolean).join(' ').toLowerCase()
      return matchesStatus && (!term || haystack.includes(term))
    })
  }, [data, search, statusFilter])

  const previewHours = form.status === 'work' ? Math.max(0, Number(form.hours) || 0) : 0
  const previewNative = previewHours * Math.max(0, Number(form.hourlyRate) || 0)
  const previewPhp = previewNative * Math.max(0, Number(form.exchangeRateToPhp) || 0)
  const monthLabel = monthTitle(selectedMonth)

  const openNew = () => {
    setEditingEntry(null); setForm(emptyForm(selectedMonth)); setFormError(''); setMutationError(''); setModalOpen(true)
  }
  const openEdit = (entry: TimesheetEntry) => {
    setEditingEntry(entry)
    setForm({
      workDate: entry.work_date, status: entry.status,
      hours: (entry.duration_minutes / 60).toString(),
      hourlyRate: entry.hourly_rate.toString(),
      rateCurrency: entry.rate_currency,
      exchangeRateToPhp: entry.exchange_rate_to_php.toString(),
      notes: entry.notes ?? '',
    })
    setFormError(''); setMutationError(''); setModalOpen(true)
  }
  const handleStatusChange = (status: TimesheetStatus) => {
    setForm(current => status === 'work'
      ? { ...current, status, hours: current.hours === '0' ? '8' : current.hours }
      : { ...current, status, hours: '0', hourlyRate: '0', rateCurrency: 'PHP', exchangeRateToPhp: '1' })
  }
  const handleCurrencyChange = (rateCurrency: string) => {
    setForm(current => ({ ...current, rateCurrency, exchangeRateToPhp: rateCurrency === 'PHP' ? '1' : '' }))
  }
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setFormError(''); setSaving(true)
    const input: TimesheetEntryInput = {
      workDate: form.workDate,
      status: form.status,
      durationMinutes: form.status === 'work' ? Math.round(Number(form.hours) * 60) : 0,
      hourlyRate: form.status === 'work' ? Number(form.hourlyRate) : 0,
      rateCurrency: form.status === 'work' ? form.rateCurrency : 'PHP',
      exchangeRateToPhp: form.status === 'work' ? Number(form.exchangeRateToPhp) : 1,
      notes: form.notes,
    }
    try {
      if (editingEntry) await updateTimesheetEntry(editingEntry.id, input)
      else await createTimesheetEntry(input)
      setModalOpen(false); setRefreshKey(value => value + 1)
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to save timesheet entry.')
    } finally { setSaving(false) }
  }
  const handleDelete = async (entry: TimesheetEntry) => {
    if (!window.confirm('Delete the timesheet entry for ' + dateTitle(entry.work_date) + '? This cannot be undone.')) return
    setMutationError('')
    try { await deleteTimesheetEntry(entry.id); setRefreshKey(value => value + 1) }
    catch (cause) { setMutationError(cause instanceof Error ? cause.message : 'Unable to delete timesheet entry.') }
  }

  return <div className="page-content timesheet-page">
    <div className="page-heading timesheet-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Timesheet</h1><p className="page-description">Track your daily hours and estimate earnings from your recorded work.</p></div>
      <div className="timesheet-heading-actions">
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-primary" onClick={openNew}><Plus size={16}/> Record a day</button>
      </div>
    </div>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss error"><X size={14}/></button></div>}

    <section className="timesheet-metric-grid">
      <MetricCard title="Hours worked" helper="Total recorded work duration" tone="timesheet-blue" icon={<Clock3 size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : (data?.monthHours ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 2 }) + 'h'}</strong>
      </MetricCard>
      <MetricCard title="Estimated earnings" helper="Converted using each entry's PHP exchange rate" tone="timesheet-green" icon={<Wallet size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : peso(data?.monthEarningsPhp ?? 0)}</strong>
      </MetricCard>
      <MetricCard title="Work days" helper="Days marked with work status" tone="timesheet-violet" icon={<CheckCircle2 size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : String(data?.workDays ?? 0)}</strong>
      </MetricCard>
      <MetricCard title="Leave & rest days" helper="Tracked separately from work hours" tone="timesheet-orange" icon={<CalendarDays size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : String((data?.leaveDays ?? 0) + (data?.restDays ?? 0))}</strong>
        <span className="timesheet-metric-subvalue">{loading ? '' : (data?.leaveDays ?? 0) + ' leave · ' + (data?.restDays ?? 0) + ' rest days'}</span>
      </MetricCard>
    </section>

    <section className="timesheet-analytics-grid">
      <article className="panel timesheet-chart-panel">
        <div className="timesheet-panel-heading"><div><p className="eyebrow">WORKLOAD TREND</p><h2>Hours by month</h2><p>Six-month view ending {monthLabel}</p></div><span className="timesheet-panel-icon"><FileClock size={17}/></span></div>
        <div className="timesheet-chart">
          {loading ? <div className="timesheet-chart-empty">Loading chart...</div> : <ResponsiveContainer width="100%" height={230}>
            <AreaChart data={data?.monthlyTrend ?? []} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <defs><linearGradient id="timesheetHoursFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3985e8" stopOpacity={0.24}/><stop offset="95%" stopColor="#3985e8" stopOpacity={0.01}/></linearGradient></defs>
              <CartesianGrid stroke="#edf1f6" strokeDasharray="3 4" vertical={false}/>
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#929eae', fontSize: 10 }}/>
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#929eae', fontSize: 9 }} tickFormatter={(value: number) => String(value) + 'h'}/>
              <Tooltip formatter={(value) => [Number(value ?? 0).toFixed(2) + ' hours', 'Worked']}/>
              <Area type="monotone" dataKey="hours" name="Hours worked" stroke="#3479d8" strokeWidth={2.5} fill="url(#timesheetHoursFill)" activeDot={{ r: 5, strokeWidth: 0 }}/>
            </AreaChart>
          </ResponsiveContainer>}
        </div>
      </article>

      <article className="panel timesheet-pay-panel">
        <div className="timesheet-panel-heading"><div><p className="eyebrow">EARNINGS BREAKDOWN</p><h2>By rate currency</h2><p>Native-currency earnings for {monthLabel}</p></div><span className="timesheet-panel-icon timesheet-panel-icon-green"><Wallet size={17}/></span></div>
        {loading ? <div className="timesheet-currency-empty">Loading earnings...</div> : data?.nativeEarningsByCurrency.length ? <div className="timesheet-currency-list">
          {data.nativeEarningsByCurrency.map(item => <div className="timesheet-currency-row" key={item.currency}><span className="timesheet-currency-code">{item.currency}</span><strong>{currencyMoney(item.amount, item.currency)}</strong></div>)}
        </div> : <div className="timesheet-currency-empty"><span><Wallet size={20}/></span><strong>No earnings recorded</strong><p>Work entries with a non-zero hourly rate will appear here.</p></div>}
        <div className="timesheet-pay-note"><CheckCircle2 size={14}/><span>PHP equivalent is calculated per entry using its stored exchange rate. No currencies are added together.</span></div>
      </article>
    </section>

    <section className="panel timesheet-records-panel">
      <div className="timesheet-records-heading">
        <div><p className="eyebrow">DAILY RECORDS</p><h2>{monthLabel} timesheet</h2><p>One entry per calendar date. Edit an existing day to correct its details.</p></div>
        <span className="timesheet-record-count">{data?.entries.length ?? 0} entries</span>
      </div>
      <div className="timesheet-toolbar">
        <label className="timesheet-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search date, status, or notes..."/></label>
        <label className="timesheet-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
      </div>
      {loading ? <div className="timesheet-state"><RefreshCw size={18} className="spin"/> Loading timesheet entries...</div> : <div className="timesheet-table-wrap">
        <table className="timesheet-table">
          <thead><tr><th>Work date</th><th>Status</th><th>Duration</th><th>Hourly rate</th><th>Estimated earnings</th><th>Notes</th><th aria-label="Actions"/></tr></thead>
          <tbody>
            {visibleEntries.map(entry => <tr key={entry.id}>
              <td><strong>{dateTitle(entry.work_date)}</strong></td>
              <td><span className={'timesheet-status timesheet-status-' + entry.status}>{statusLabel(entry.status)}</span></td>
              <td className="timesheet-duration">{entry.duration_minutes ? hoursLabel(entry.duration_minutes) : '—'}</td>
              <td>{entry.status === 'work' ? currencyMoney(entry.hourly_rate, entry.rate_currency) + '/hr' : '—'}</td>
              <td><strong className="timesheet-earnings">{entry.earnings_native && entry.earnings_native > 0 ? currencyMoney(entry.earnings_native, entry.rate_currency) : '—'}</strong>{entry.earnings_php && entry.earnings_php > 0 && entry.rate_currency !== 'PHP' && <small className="timesheet-php-subline">{peso(entry.earnings_php)}</small>}</td>
              <td className="timesheet-notes">{entry.notes || '—'}</td>
              <td><div className="timesheet-row-actions"><button className="icon-button" onClick={() => openEdit(entry)} aria-label={'Edit ' + entry.work_date}><Edit3 size={14}/></button><button className="icon-button timesheet-delete" onClick={() => void handleDelete(entry)} aria-label={'Delete ' + entry.work_date}><Trash2 size={14}/></button></div></td>
            </tr>)}
            {!visibleEntries.length && <tr><td colSpan={7}><div className="timesheet-empty"><span><FileClock size={21}/></span><strong>{data?.entries.length ? 'No matching entries' : 'No timesheet entries yet'}</strong><p>{data?.entries.length ? 'Try another search or status filter.' : 'Record your first work day, leave day, or rest day.'}</p>{!data?.entries.length && <button className="button button-primary" onClick={openNew}><Plus size={14}/> Record a day</button>}</div></td></tr>}
          </tbody>
        </table>
      </div>}
    </section>

    {modalOpen && <ModalShell title={editingEntry ? 'Edit timesheet entry' : 'Record a day'} description="Record the daily duration and pay rate used to estimate earnings." onClose={() => setModalOpen(false)}>
      <form className="timesheet-form" onSubmit={handleSubmit}>
        <div className="timesheet-form-grid">
          <label>Work date<input required type="date" min={selectedMonth + '-01'} max={lastDateOfMonth(selectedMonth)} value={form.workDate} onChange={event => setForm(current => ({ ...current, workDate: event.target.value }))}/></label>
          <label>Day status<select value={form.status} onChange={event => handleStatusChange(event.target.value as TimesheetStatus)}>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        </div>
        {form.status === 'work' ? <>
          <div className="timesheet-form-grid">
            <label>Hours worked<input required type="number" min="0" max="24" step="0.01" value={form.hours} onChange={event => setForm(current => ({ ...current, hours: event.target.value }))}/><small>Enter total daily hours as a decimal. Maximum 24 hours.</small></label>
            <label>Hourly rate<input required type="number" min="0" step="0.0001" value={form.hourlyRate} onChange={event => setForm(current => ({ ...current, hourlyRate: event.target.value }))}/></label>
          </div>
          <div className="timesheet-form-grid">
            <label>Rate currency<select value={form.rateCurrency} onChange={event => handleCurrencyChange(event.target.value)}>{CURRENCIES.map(currency => <option key={currency}>{currency}</option>)}</select></label>
            <label>Exchange rate to PHP<input required type="number" min="0.00000001" step="0.00000001" value={form.exchangeRateToPhp} disabled={form.rateCurrency === 'PHP'} onChange={event => setForm(current => ({ ...current, exchangeRateToPhp: event.target.value }))}/><small>{form.rateCurrency === 'PHP' ? 'PHP rate is fixed at 1.' : 'Enter the historical PHP value of one ' + form.rateCurrency + '.'}</small></label>
          </div>
          <div className="timesheet-earnings-preview"><span>Estimated earnings</span><div><strong>{currencyMoney(previewNative, form.rateCurrency)}</strong><small>{peso(previewPhp)} PHP equivalent</small></div></div>
        </> : <div className="timesheet-status-note"><CalendarDays size={16}/><span>{form.status === 'leave' ? 'Leave day' : 'Rest day'} is recorded with zero work minutes and does not calculate earnings under the current database rules.</span></div>}
        <label>Notes <span className="timesheet-optional">Optional</span><textarea rows={3} maxLength={1000} value={form.notes} onChange={event => setForm(current => ({ ...current, notes: event.target.value }))} placeholder="Project, shift notes, or leave details"/></label>
        {formError && <p className="timesheet-form-error">{formError}</p>}
        <div className="timesheet-modal-actions"><button type="button" className="button button-secondary" onClick={() => setModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving}>{saving ? 'Saving...' : editingEntry ? 'Save changes' : 'Save entry'}</button></div>
      </form>
    </ModalShell>}
  </div>
}
