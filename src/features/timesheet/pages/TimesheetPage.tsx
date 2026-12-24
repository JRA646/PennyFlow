import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  BriefcaseBusiness, CalendarDays, CheckCircle2, Clock3, Edit3, FileClock, ChevronLeft, ChevronRight,
  Plus, RefreshCw, Search, Settings2, ToggleLeft, ToggleRight, Trash2, Wallet, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createTimesheetEntry, createTimesheetJob, deleteTimesheetEntry,
  getTimesheetOverview, setTimesheetJobActive, updateTimesheetEntry, updateTimesheetJob,
} from '../services/timesheetService'
import type {
  TimesheetEntry, TimesheetEntryInput, TimesheetJob, TimesheetJobInput,
  TimesheetOverview, TimesheetStatus,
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
const lastDateOfMonth = (month: string) => {
  const parts = month.split('-').map(Number)
  return [parts[0], String(parts[1]).padStart(2, '0'), String(new Date(parts[0], parts[1], 0).getDate()).padStart(2, '0')].join('-')
}
const dateForMonth = (month: string) => month === today().slice(0, 7) ? today() : month + '-01'
const monthTitle = (month: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00'))
const dateTitle = (value: string) => new Intl.DateTimeFormat('en-PH', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value + 'T00:00:00'))
const peso = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 2 }).format(value)
const currencyMoney = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return currency + ' ' + value.toLocaleString('en-PH', { maximumFractionDigits: 2 }) }
}
const statusLabel = (status: string) => STATUS_OPTIONS.find(item => item.value === status)?.label ?? status
const durationLabel = (minutes: number) => {
  const hours = Math.floor(minutes / 60)
  const remaining = minutes % 60
  return hours + 'h ' + String(remaining).padStart(2, '0') + 'm'
}
interface EntryFormState {
  workDate: string
  jobId: string
  status: TimesheetStatus
  hours: string
  minutes: string
  notes: string
}
interface JobFormState {
  name: string
  hourlyRate: string
  rateCurrency: string
  exchangeRateToPhp: string
  notes: string
}
const emptyEntryForm = (month: string, jobId = ''): EntryFormState => ({
  workDate: dateForMonth(month), jobId, status: 'work', hours: '8', minutes: '0', notes: '',
})
const emptyJobForm = (): JobFormState => ({
  name: '', hourlyRate: '', rateCurrency: 'PHP', exchangeRateToPhp: '1', notes: '',
})
function MetricCard({ title, helper, tone, icon, children }: {
  title: string; helper: string; tone: string; icon: ReactNode; children: ReactNode
}) {
  return <article className="timesheet-metric panel">
    <div className="timesheet-metric-top"><span className={'timesheet-metric-icon ' + tone}>{icon}</span><span className="timesheet-metric-period">SELECTED MONTH</span></div>
    <p>{title}</p>{children}<small>{helper}</small>
  </article>
}
function ModalShell({ title, description, onClose, children, small = false }: {
  title: string; description: string; onClose: () => void; children: ReactNode; small?: boolean
}) {
  return <div className="timesheet-modal-overlay" role="presentation">
    <section className={'timesheet-modal' + (small ? ' timesheet-modal-small' : '')} role="dialog" aria-modal="true" aria-label={title}>
      <div className="timesheet-modal-heading"><div><h2>{title}</h2><p>{description}</p></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17}/></button>
      </div>
      {children}
    </section>
  </div>
}

export function TimesheetPage() {
  const { selectedMonth, setSelectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<TimesheetOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTab, setActiveTab] = useState<'daily' | 'settings'>('daily')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [jobFilter, setJobFilter] = useState('all')
  const [selectedDate, setSelectedDate] = useState(() => dateForMonth(selectedMonth))

  const [entryModalOpen, setEntryModalOpen] = useState(false)
  const [editingEntry, setEditingEntry] = useState<TimesheetEntry | null>(null)
  const [entryForm, setEntryForm] = useState<EntryFormState>(() => emptyEntryForm(selectedMonth))
  const [entrySaving, setEntrySaving] = useState(false)
  const [entryError, setEntryError] = useState('')

  const [jobModalOpen, setJobModalOpen] = useState(false)
  const [editingJob, setEditingJob] = useState<TimesheetJob | null>(null)
  const [jobForm, setJobForm] = useState<JobFormState>(emptyJobForm)
  const [jobSaving, setJobSaving] = useState(false)
  const [jobError, setJobError] = useState('')

  const requestId = useRef(0)
  const load = useCallback(async (isRefresh = false) => {
    const currentRequest = ++requestId.current
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try {
      const result = await getTimesheetOverview(selectedMonth)
      if (currentRequest === requestId.current) setData(result)
    } catch (cause) {
      if (currentRequest === requestId.current) setError(cause instanceof Error ? cause.message : 'Unable to load timesheet records.')
    } finally {
      if (currentRequest === requestId.current) { setLoading(false); setRefreshing(false) }
    }
  }, [selectedMonth])
  useEffect(() => { void load() }, [load, refreshKey])
  useEffect(() => {
    setSelectedDate(current => current.startsWith(selectedMonth + '-') ? current : dateForMonth(selectedMonth))
  }, [selectedMonth])

  const visibleEntries = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.entries ?? []).filter(entry => {
      const matchesStatus = statusFilter === 'all' || entry.status === statusFilter
      const matchesJob = jobFilter === 'all' || entry.job_id === jobFilter
      const haystack = [entry.work_date, entry.status, entry.notes, entry.rate_currency, entry.job_name].filter(Boolean).join(' ').toLowerCase()
      return matchesStatus && matchesJob && (!term || haystack.includes(term))
    })
  }, [data, search, statusFilter, jobFilter])

  const entriesByDate = useMemo(() => {
    const grouped = new Map<string, TimesheetEntry[]>()
    for (const entry of visibleEntries) {
      const current = grouped.get(entry.work_date) ?? []
      current.push(entry)
      grouped.set(entry.work_date, current)
    }
    for (const entries of grouped.values()) entries.sort((a, b) => a.job_name.localeCompare(b.job_name))
    return grouped
  }, [visibleEntries])

  const calendarCells = useMemo(() => {
    const [year, month] = selectedMonth.split('-').map(Number)
    const firstOfSelectedMonth = new Date(year, month - 1, 1)
    const mondayOffset = (firstOfSelectedMonth.getDay() + 6) % 7
    const gridStart = new Date(year, month - 1, 1 - mondayOffset)
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index)
      const key = [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
      return { key, day: date.getDate(), inMonth: key.startsWith(selectedMonth + '-'), entries: entriesByDate.get(key) ?? [] }
    })
  }, [selectedMonth, entriesByDate])

  const selectedDayEntries = entriesByDate.get(selectedDate) ?? []
  const selectedDayMinutes = selectedDayEntries.reduce((total, entry) => total + entry.duration_minutes, 0)
  const selectedDayEarnings = selectedDayEntries.reduce((total, entry) => total + (entry.earnings_php ?? 0), 0)

  const changeCalendarMonth = (offset: number) => {
    const [year, month] = selectedMonth.split('-').map(Number)
    const next = new Date(year, month - 1 + offset, 1)
    const nextMonth = next.getFullYear() + '-' + String(next.getMonth() + 1).padStart(2, '0')
    setSelectedMonth(nextMonth)
    setSelectedDate(nextMonth + '-01')
  }

  const selectedJob = data?.jobs.find(job => job.id === entryForm.jobId) ?? null
  const useHistoricalRate = Boolean(editingEntry && editingEntry.job_id === entryForm.jobId)
  const effectiveHourlyRate = useHistoricalRate ? (editingEntry?.hourly_rate ?? 0) : (selectedJob?.hourly_rate ?? 0)
  const effectiveCurrency = useHistoricalRate ? (editingEntry?.rate_currency ?? 'PHP') : (selectedJob?.rate_currency ?? 'PHP')
  const effectiveFx = useHistoricalRate ? (editingEntry?.exchange_rate_to_php ?? 1) : (selectedJob?.exchange_rate_to_php ?? 1)
  const durationPreviewMinutes = entryForm.status === 'work'
    ? Math.max(0, Number(entryForm.hours) || 0) * 60 + Math.max(0, Number(entryForm.minutes) || 0)
    : 0
  const previewNative = durationPreviewMinutes / 60 * effectiveHourlyRate
  const previewPhp = previewNative * effectiveFx
  const monthLabel = monthTitle(selectedMonth)

  const openNewEntry = (workDate = dateForMonth(selectedMonth)) => {
    const firstActive = data?.jobs.find(job => job.is_active)
    setEditingEntry(null)
    setEntryForm({ ...emptyEntryForm(selectedMonth, firstActive?.id ?? ''), workDate })
    setEntryError('')
    setMutationError('')
    setActiveTab('daily')
    setEntryModalOpen(true)
  }
  const openEditEntry = (entry: TimesheetEntry) => {
    setEditingEntry(entry)
    setEntryForm({
      workDate: entry.work_date,
      jobId: entry.job_id ?? '',
      status: entry.status,
      hours: String(Math.floor(entry.duration_minutes / 60)),
      minutes: String(entry.duration_minutes % 60),
      notes: entry.notes ?? '',
    })
    setEntryError('')
    setMutationError('')
    setEntryModalOpen(true)
  }
  const handleStatusChange = (status: TimesheetStatus) => {
    setEntryForm(current => status === 'work'
      ? { ...current, status, hours: current.hours === '0' && current.minutes === '0' ? '8' : current.hours }
      : { ...current, status, hours: '0', minutes: '0' })
  }
  const handleEntrySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setEntryError('')
    setEntrySaving(true)
    const input: TimesheetEntryInput = {
      jobId: entryForm.jobId,
      workDate: entryForm.workDate,
      status: entryForm.status,
      hours: Number(entryForm.hours),
      minutes: Number(entryForm.minutes),
      notes: entryForm.notes,
    }
    try {
      if (editingEntry) await updateTimesheetEntry(editingEntry.id, input)
      else await createTimesheetEntry(input)
      setEntryModalOpen(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setEntryError(cause instanceof Error ? cause.message : 'Unable to save timesheet entry.')
    } finally {
      setEntrySaving(false)
    }
  }
  const handleDeleteEntry = async (entry: TimesheetEntry) => {
    if (!window.confirm('Delete the ' + entry.job_name + ' entry for ' + dateTitle(entry.work_date) + '? This cannot be undone.')) return
    setMutationError('')
    try { await deleteTimesheetEntry(entry.id); setRefreshKey(value => value + 1) }
    catch (cause) { setMutationError(cause instanceof Error ? cause.message : 'Unable to delete timesheet entry.') }
  }

  const openNewJob = () => {
    setEditingJob(null)
    setJobForm(emptyJobForm())
    setJobError('')
    setMutationError('')
    setJobModalOpen(true)
  }
  const openEditJob = (job: TimesheetJob) => {
    setEditingJob(job)
    setJobForm({
      name: job.name,
      hourlyRate: String(job.hourly_rate),
      rateCurrency: job.rate_currency,
      exchangeRateToPhp: String(job.exchange_rate_to_php),
      notes: job.notes ?? '',
    })
    setJobError('')
    setMutationError('')
    setJobModalOpen(true)
  }
  const handleJobCurrencyChange = (rateCurrency: string) => {
    setJobForm(current => ({
      ...current,
      rateCurrency,
      exchangeRateToPhp: rateCurrency === 'PHP' ? '1' : '',
    }))
  }
  const handleJobSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setJobSaving(true)
    setJobError('')
    const input: TimesheetJobInput = {
      name: jobForm.name,
      hourlyRate: Number(jobForm.hourlyRate),
      rateCurrency: jobForm.rateCurrency,
      exchangeRateToPhp: Number(jobForm.exchangeRateToPhp),
      notes: jobForm.notes,
    }
    try {
      if (editingJob) await updateTimesheetJob(editingJob.id, input)
      else await createTimesheetJob(input)
      setJobModalOpen(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setJobError(cause instanceof Error ? cause.message : 'Unable to save job settings.')
    } finally {
      setJobSaving(false)
    }
  }
  const toggleJobActive = async (job: TimesheetJob) => {
    setMutationError('')
    try {
      await setTimesheetJobActive(job.id, !job.is_active)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to update job status.')
    }
  }

  return <div className="page-content timesheet-page">
    <div className="page-heading timesheet-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Timesheet</h1><p className="page-description">Track work for each client or job, using the hourly rate saved in its settings.</p></div>
      <div className="timesheet-heading-actions">
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-secondary" onClick={() => setActiveTab('settings')}><Settings2 size={14}/> Configure jobs</button>
        <button className="button button-primary" onClick={() => openNewEntry()} disabled={!data?.activeJobCount}><Plus size={16}/> Record hours</button>
      </div>
    </div>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss error"><X size={14}/></button></div>}

    <section className="timesheet-metric-grid">
      <MetricCard title="Hours worked" helper="Combined hours across all jobs" tone="timesheet-blue" icon={<Clock3 size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : (data?.monthHours ?? 0).toLocaleString('en-PH', { maximumFractionDigits: 2 }) + 'h'}</strong>
      </MetricCard>
      <MetricCard title="Estimated earnings" helper="PHP equivalent using each entry's saved rate" tone="timesheet-green" icon={<Wallet size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : peso(data?.monthEarningsPhp ?? 0)}</strong>
      </MetricCard>
      <MetricCard title="Work days" helper="Distinct calendar days with work entries" tone="timesheet-violet" icon={<CheckCircle2 size={19}/>}>
        <strong className="timesheet-metric-number">{loading ? '—' : String(data?.workDays ?? 0)}</strong>
      </MetricCard>
      <MetricCard title="Leave & rest days" helper="Distinct dates tracked as leave or rest" tone="timesheet-orange" icon={<CalendarDays size={19}/>}>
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
        </div> : <div className="timesheet-currency-empty"><span><Wallet size={20}/></span><strong>No earnings recorded</strong><p>Work entries with saved hourly rates will appear here.</p></div>}
        <div className="timesheet-pay-note"><CheckCircle2 size={14}/><span>Each entry keeps the hourly rate and exchange rate that applied when it was recorded. Updating a job's settings changes future entries only.</span></div>
      </article>
    </section>

    <section className="panel timesheet-workspace">
      <div className="timesheet-workspace-heading">
        <div><p className="eyebrow">TIMESHEET WORKSPACE</p><h2>{activeTab === 'daily' ? monthLabel + ' daily records' : 'Job and rate settings'}</h2><p>{activeTab === 'daily' ? 'A separate record can be added for each job on the same date.' : 'Set up one profile for each role, client, or freelance contract.'}</p></div>
        <span className="timesheet-month-context"><CalendarDays size={14}/>{monthLabel}</span>
      </div>
      <div className="timesheet-tabs" role="tablist" aria-label="Timesheet sections">
        <button role="tab" aria-selected={activeTab === 'daily'} className={activeTab === 'daily' ? 'active' : ''} onClick={() => setActiveTab('daily')}><FileClock size={14}/> Daily records <span>{data?.entries.length ?? 0}</span></button>
        <button role="tab" aria-selected={activeTab === 'settings'} className={activeTab === 'settings' ? 'active' : ''} onClick={() => setActiveTab('settings')}><BriefcaseBusiness size={14}/> Job settings <span>{data?.activeJobCount ?? 0}</span></button>
      </div>

      {activeTab === 'daily' ? <>
        <div className="timesheet-toolbar">
          <label className="timesheet-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search job, date, or notes..."/></label>
          <label className="timesheet-filter"><span>Job</span><select value={jobFilter} onChange={event => setJobFilter(event.target.value)}><option value="all">All jobs</option>{(data?.jobs ?? []).map(job => <option key={job.id} value={job.id}>{job.name}{job.is_active ? '' : ' (inactive)'}</option>)}</select></label>
          <label className="timesheet-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        </div>
        {loading ? <div className="timesheet-state"><RefreshCw size={18} className="spin"/> Loading timesheet entries...</div> : <>
          <div className="timesheet-calendar">
            <div className="timesheet-calendar-heading">
              <div className="timesheet-calendar-month">
                <button className="icon-button" onClick={() => changeCalendarMonth(-1)} aria-label="Previous month"><ChevronLeft size={17}/></button>
                <strong>{monthLabel}</strong>
                <button className="icon-button" onClick={() => changeCalendarMonth(1)} aria-label="Next month"><ChevronRight size={17}/></button>
              </div>
              <div className="timesheet-calendar-actions">
                <span>{visibleEntries.length} matching record{visibleEntries.length === 1 ? '' : 's'}</span>
                <button className="button button-secondary button-compact" onClick={() => { setSelectedDate(today()); if (today().slice(0, 7) !== selectedMonth) setSelectedMonth(today().slice(0, 7)) }}>Today</button>
                <button className="button button-primary button-compact" onClick={() => openNewEntry(selectedDate)} disabled={!data?.activeJobCount}><Plus size={14}/> Add to selected day</button>
              </div>
            </div>
            <div className="timesheet-calendar-weekdays" aria-hidden="true">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => <span key={day}>{day}</span>)}
            </div>
            <div className="timesheet-calendar-grid">
              {calendarCells.map(cell => {
                const isSelected = selectedDate === cell.key
                const isToday = today() === cell.key
                return <button
                  type="button"
                  key={cell.key}
                  className={'timesheet-calendar-day' + (cell.inMonth ? '' : ' is-outside') + (isSelected ? ' is-selected' : '') + (isToday ? ' is-today' : '')}
                  onClick={() => {
                    if (!cell.inMonth) setSelectedMonth(cell.key.slice(0, 7))
                    setSelectedDate(cell.key)
                  }}
                  aria-pressed={isSelected}
                  aria-label={dateTitle(cell.key) + ', ' + cell.entries.length + ' records'}
                >
                  <span className="timesheet-calendar-day-number">{cell.day}</span>
                  {cell.entries.length > 0 && <div className="timesheet-calendar-events">
                    {cell.entries.slice(0, 2).map(entry => <span className={'timesheet-calendar-event event-' + entry.status} key={entry.id}>
                      <i/>{entry.job_name}<small>{entry.status === 'work' ? durationLabel(entry.duration_minutes) : statusLabel(entry.status)}</small>
                    </span>)}
                    {cell.entries.length > 2 && <span className="timesheet-calendar-more">+{cell.entries.length - 2} more</span>}
                  </div>}
                  {!cell.entries.length && cell.inMonth && <span className="timesheet-calendar-empty-mark">·</span>}
                </button>
              })}
            </div>
            <div className="timesheet-calendar-legend">
              <span><i className="legend-work"/> Work</span><span><i className="legend-leave"/> Leave</span><span><i className="legend-rest"/> Rest day</span>
              <small>Choose a date to view or add its records. Dates with multiple jobs show additional entries.</small>
            </div>
          </div>

          <section className="timesheet-selected-day">
            <div className="timesheet-selected-day-heading">
              <div><p className="eyebrow">DAILY RECORDS</p><h3>{dateTitle(selectedDate)}</h3><p>{selectedDayEntries.length} job record{selectedDayEntries.length === 1 ? '' : 's'} · {durationLabel(selectedDayMinutes)} total</p></div>
              <div className="timesheet-selected-day-totals"><small>Estimated PHP earnings</small><strong>{peso(selectedDayEarnings)}</strong></div>
            </div>
            {selectedDayEntries.length ? <div className="timesheet-day-entry-list">
              {selectedDayEntries.map(entry => <article className="timesheet-day-entry" key={entry.id}>
                <span className={'timesheet-day-entry-icon entry-' + entry.status}><BriefcaseBusiness size={16}/></span>
                <div className="timesheet-day-entry-main">
                  <div className="timesheet-day-entry-title"><strong>{entry.job_name}</strong><span className={'timesheet-status timesheet-status-' + entry.status}>{statusLabel(entry.status)}</span></div>
                  <div className="timesheet-day-entry-meta">
                    <span><Clock3 size={12}/>{entry.duration_minutes ? durationLabel(entry.duration_minutes) : 'No hours'}</span>
                    <span>{entry.status === 'work' ? currencyMoney(entry.hourly_rate, entry.rate_currency) + '/hr' : '—'}</span>
                    <span>{entry.earnings_native && entry.earnings_native > 0 ? currencyMoney(entry.earnings_native, entry.rate_currency) : '—'}</span>
                    {entry.earnings_php && entry.earnings_php > 0 && entry.rate_currency !== 'PHP' && <span className="timesheet-day-php">{peso(entry.earnings_php)} PHP</span>}
                  </div>
                  {entry.notes && <p className="timesheet-day-entry-notes">{entry.notes}</p>}
                </div>
                <div className="timesheet-row-actions">
                  <button className="icon-button" onClick={() => openEditEntry(entry)} aria-label={'Edit ' + entry.job_name + ' ' + entry.work_date}><Edit3 size={14}/></button>
                  <button className="icon-button timesheet-delete" onClick={() => void handleDeleteEntry(entry)} aria-label={'Delete ' + entry.job_name + ' ' + entry.work_date}><Trash2 size={14}/></button>
                </div>
              </article>)}
            </div> : <div className="timesheet-selected-day-empty">
              <span><CalendarDays size={20}/></span><strong>No records for this date</strong>
              <p>Select another day or add a work, leave, or rest-day record.</p>
              {!data?.activeJobCount && <button className="button button-secondary button-compact" onClick={() => setActiveTab('settings')}><Settings2 size={13}/> Configure a job first</button>}
            </div>}
          </section>
        </>}
      </> : <div className="timesheet-job-settings">
        <div className="timesheet-settings-intro"><div><strong>Separate settings for each job</strong><p>For example, create one profile for Existco and another for freelance work. Each daily entry stores a snapshot of the selected job's rate.</p></div><button className="button button-primary" onClick={openNewJob}><Plus size={15}/> Add job</button></div>
        {loading ? <div className="timesheet-state"><RefreshCw size={18} className="spin"/> Loading job settings...</div> : data?.jobs.length ? <div className="timesheet-job-grid">
          {data.jobs.map(job => <article className={'timesheet-job-card' + (!job.is_active ? ' is-inactive' : '')} key={job.id}>
            <div className="timesheet-job-card-top"><span className="timesheet-job-icon"><BriefcaseBusiness size={17}/></span><span className={'timesheet-job-status ' + (job.is_active ? 'is-active' : '')}>{job.is_active ? 'Active' : 'Inactive'}</span></div>
            <h3>{job.name}</h3>
            <p className="timesheet-job-rate">{currencyMoney(job.hourly_rate, job.rate_currency)}<small> / hour</small></p>
            {job.rate_currency !== 'PHP' && <p className="timesheet-job-fx">FX to PHP: 1 {job.rate_currency} = {job.exchange_rate_to_php.toLocaleString('en-PH', { maximumFractionDigits: 8 })} PHP</p>}
            {job.notes && <p className="timesheet-job-notes">{job.notes}</p>}
            <div className="timesheet-job-actions"><button className="button button-secondary button-compact" onClick={() => openEditJob(job)}><Edit3 size={13}/> Edit rate</button><button className="timesheet-job-toggle" onClick={() => void toggleJobActive(job)}>{job.is_active ? <><ToggleRight size={17}/> Deactivate</> : <><ToggleLeft size={17}/> Activate</>}</button></div>
          </article>)}
        </div> : <div className="timesheet-empty timesheet-empty-jobs"><span><BriefcaseBusiness size={21}/></span><strong>No job profiles configured</strong><p>Create job profiles for each role or client, and save the hourly rate you want used for new entries.</p><button className="button button-primary" onClick={openNewJob}><Plus size={14}/> Add your first job</button></div>}
      </div>}
    </section>

    {entryModalOpen && <ModalShell title={editingEntry ? 'Edit timesheet entry' : 'Record worked hours'} description="Choose the job, then enter the time worked as hours and minutes." onClose={() => setEntryModalOpen(false)}>
      <form className="timesheet-form" onSubmit={handleEntrySubmit}>
        <label>Job / client<select required value={entryForm.jobId} onChange={event => setEntryForm(current => ({ ...current, jobId: event.target.value }))}><option value="">Select a job</option>{(data?.jobs ?? []).filter(job => job.is_active || job.id === entryForm.jobId).map(job => <option value={job.id} key={job.id}>{job.name}{job.is_active ? '' : ' (inactive)'}</option>)}</select></label>
        <div className="timesheet-job-rate-preview">
          <span><BriefcaseBusiness size={14}/>{selectedJob?.name ?? 'Select a job'}</span>
          <strong>{selectedJob ? currencyMoney(effectiveHourlyRate, effectiveCurrency) + ' / hour' : 'No rate selected'}</strong>
          {selectedJob && effectiveCurrency !== 'PHP' && <small>PHP equivalent rate: {peso(effectiveHourlyRate * effectiveFx)} / hour</small>}
          {useHistoricalRate && <small>This entry keeps the rate saved when it was originally recorded. Job settings changes apply to future entries.</small>}
        </div>
        <div className="timesheet-form-grid">
          <label>Work date<input required type="date" min={selectedMonth + '-01'} max={lastDateOfMonth(selectedMonth)} value={entryForm.workDate} onChange={event => setEntryForm(current => ({ ...current, workDate: event.target.value }))}/></label>
          <label>Day status<select value={entryForm.status} onChange={event => handleStatusChange(event.target.value as TimesheetStatus)}>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        </div>
        {entryForm.status === 'work' ? <>
          <div className="timesheet-worked-time">
            <div className="timesheet-worked-time-heading"><strong>Worked time</strong><span>Enter hours and minutes separately</span></div>
            <div className="timesheet-time-inputs">
              <label><input required type="number" min="0" max="24" step="1" inputMode="numeric" value={entryForm.hours} onChange={event => setEntryForm(current => ({ ...current, hours: event.target.value }))}/><span>Hours</span></label>
              <b>:</b>
              <label><input required type="number" min="0" max="59" step="1" inputMode="numeric" value={entryForm.minutes} onChange={event => setEntryForm(current => ({ ...current, minutes: event.target.value }))}/><span>Minutes</span></label>
            </div>
            <small className="timesheet-duration-hint">Example: 7 hours and 30 minutes = 7:30. Maximum 24 hours per job per day.</small>
          </div>
          <div className="timesheet-earnings-preview"><span>Estimated earnings</span><div><strong>{selectedJob ? currencyMoney(previewNative, effectiveCurrency) : '—'}</strong><small>{selectedJob ? peso(previewPhp) + ' PHP equivalent' : 'Choose a job to calculate earnings'}</small></div></div>
        </> : <div className="timesheet-status-note"><CalendarDays size={16}/><span>{entryForm.status === 'leave' ? 'Leave day' : 'Rest day'} will be saved against the selected job with zero worked hours and no calculated earnings.</span></div>}
        <label>Notes <span className="timesheet-optional">Optional</span><textarea rows={3} maxLength={1000} value={entryForm.notes} onChange={event => setEntryForm(current => ({ ...current, notes: event.target.value }))} placeholder="Project, client, shift, or leave details"/></label>
        {entryError && <p className="timesheet-form-error">{entryError}</p>}
        <div className="timesheet-modal-actions"><button type="button" className="button button-secondary" onClick={() => setEntryModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={entrySaving || !entryForm.jobId}>{entrySaving ? 'Saving...' : editingEntry ? 'Save changes' : 'Save entry'}</button></div>
      </form>
    </ModalShell>}

    {jobModalOpen && <ModalShell title={editingJob ? 'Edit job settings' : 'Add job profile'} description="Set the hourly rate and currency used when you record future work for this job." onClose={() => setJobModalOpen(false)} small>
      <form className="timesheet-form" onSubmit={handleJobSubmit}>
        <label>Job or client name<input required maxLength={100} value={jobForm.name} onChange={event => setJobForm(current => ({ ...current, name: event.target.value }))} placeholder="e.g. Existco, Freelance client"/></label>
        <div className="timesheet-form-grid">
          <label>Hourly rate<input required type="number" min="0" step="0.0001" value={jobForm.hourlyRate} onChange={event => setJobForm(current => ({ ...current, hourlyRate: event.target.value }))} placeholder="Enter your rate"/></label>
          <label>Rate currency<select value={jobForm.rateCurrency} onChange={event => handleJobCurrencyChange(event.target.value)}>{CURRENCIES.map(currency => <option key={currency}>{currency}</option>)}</select></label>
        </div>
        <label>Exchange rate to PHP<input required type="number" min="0.00000001" step="0.00000001" value={jobForm.exchangeRateToPhp} disabled={jobForm.rateCurrency === 'PHP'} onChange={event => setJobForm(current => ({ ...current, exchangeRateToPhp: event.target.value }))}/><small>{jobForm.rateCurrency === 'PHP' ? 'PHP is fixed at 1.0.' : 'Enter the PHP value of one ' + jobForm.rateCurrency + '. This is saved with new time entries as the FX snapshot.'}</small></label>
        <label>Notes <span className="timesheet-optional">Optional</span><textarea rows={3} maxLength={1000} value={jobForm.notes} onChange={event => setJobForm(current => ({ ...current, notes: event.target.value }))} placeholder="Role, contract, pay schedule, or other notes"/></label>
        {editingJob && <p className="timesheet-form-note">Changing this rate affects future entries only. Previously recorded entries keep their original rate and exchange-rate snapshot.</p>}
        {jobError && <p className="timesheet-form-error">{jobError}</p>}
        <div className="timesheet-modal-actions"><button type="button" className="button button-secondary" onClick={() => setJobModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={jobSaving}>{jobSaving ? 'Saving...' : editingJob ? 'Save job settings' : 'Create job'}</button></div>
      </form>
    </ModalShell>}
  </div>
}
