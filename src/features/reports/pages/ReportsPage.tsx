import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import {
  ArrowDownRight, ArrowUpRight, CalendarDays, Clock3, Download, Printer,
  RefreshCw, Search, TrendingDown, TrendingUp, Wallet,
} from 'lucide-react'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import { getReportsOverview } from '../services/reportService'
import type { ReportRecord, ReportRecordType, ReportsOverview } from '../types/report.types'
import './ReportsPage.css'

const peso = (value: number) => new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(value)
const compactPeso = (value: number) => new Intl.NumberFormat('en-PH', {
  style: 'currency', currency: 'PHP', notation: 'compact', maximumFractionDigits: 1,
}).format(value)
const currencyAmount = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return currency + ' ' + value.toLocaleString('en-PH', { maximumFractionDigits: 2 }) }
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('en-PH', {
  day: '2-digit', month: 'short', year: 'numeric',
}).format(new Date(value + 'T00:00:00'))
const today = () => {
  const now = new Date()
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}
const isoDate = (date: Date) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
const defaultRange = (selectedMonth: string) => {
  const parts = selectedMonth.split('-').map(Number)
  const first = new Date(parts[0], parts[1] - 6, 1)
  const last = new Date(parts[0], parts[1], 0)
  return { from: isoDate(first), to: isoDate(last) }
}
const typeLabels: Record<ReportRecordType, string> = {
  income: 'Income', expense: 'Expense', debt_payment: 'Debt payment',
  savings: 'Savings', timesheet: 'Timesheet estimate',
}
const csvCell = (value: string | number | null) => {
  let normalized = value === null ? '' : String(value)
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(normalized)) normalized = "'" + normalized
  return '"' + normalized.replace(/"/g, '""') + '"'
}
const downloadCsv = (rows: string[][], filename: string) => {
  const csv = '\ufeff' + rows.map(row => row.map(value => csvCell(value)).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

function MetricCard({ title, value, helper, icon, tone }: {
  title: string; value: string; helper: string; icon: ReactNode; tone: string
}) {
  return <article className="report-metric panel">
    <div className="report-metric-top"><span className={'report-metric-icon ' + tone}>{icon}</span><span className="report-metric-label">SELECTED PERIOD</span></div>
    <p>{title}</p><strong>{value}</strong><small>{helper}</small>
  </article>
}
function BreakdownList({ items, emptyText }: {
  items: { key: string; name: string; amountPhp: number; transactionCount: number; color: string }[]
  emptyText: string
}) {
  const max = Math.max(1, ...items.map(item => item.amountPhp))
  return items.length ? <div className="report-breakdown-list">
    {items.slice(0, 7).map(item => <div className="report-breakdown-row" key={item.key}>
      <div className="report-breakdown-top"><span><i style={{ background: item.color }}/>{item.name}</span><strong>{peso(item.amountPhp)}</strong></div>
      <div className="report-progress"><span style={{ width: Math.max(1, item.amountPhp / max * 100) + '%', background: item.color }}/></div>
      <small>{item.transactionCount} transaction{item.transactionCount === 1 ? '' : 's'}</small>
    </div>)}
  </div> : <div className="report-empty">{emptyText}</div>
}
function recordAmount(record: ReportRecord) {
  if (record.type === 'debt_payment') return currencyAmount(record.amount, record.currency)
  if (record.type === 'timesheet') return peso(record.amountPhp ?? 0) + ' est.'
  return currencyAmount(record.amount, record.currency)
}
function RecordTypePill({ type }: { type: ReportRecordType }) {
  return <span className={'report-type report-type-' + type}>{typeLabels[type]}</span>
}
function formatDuration(hours: number) {
  const wholeHours = Math.floor(hours)
  const minutes = Math.round((hours - wholeHours) * 60)
  return minutes ? String(wholeHours) + 'h ' + String(minutes) + 'm' : String(wholeHours) + 'h'
}

export function ReportsPage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const initialRange = defaultRange(selectedMonth)
  const [fromDate, setFromDate] = useState(initialRange.from)
  const [toDate, setToDate] = useState(initialRange.to)
  const [data, setData] = useState<ReportsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [recordType, setRecordType] = useState('all')

  const requestId = useRef(0)
  const load = useCallback(async (refresh = false) => {
    const currentRequest = ++requestId.current
    if (refresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    if (!refresh) setData(null)
    try {
      const result = await getReportsOverview(fromDate, toDate)
      if (currentRequest === requestId.current) setData(result)
    } catch (cause) {
      if (currentRequest === requestId.current) setError(cause instanceof Error ? cause.message : 'Unable to load reports.')
    } finally {
      if (currentRequest === requestId.current) { setLoading(false); setRefreshing(false) }
    }
  }, [fromDate, toDate])

  useEffect(() => { void load() }, [load])

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.records ?? []).filter(record => {
      const typeMatch = recordType === 'all' || record.type === recordType
      const text = [record.title, record.detail, record.notes, record.date, record.currency].join(' ').toLowerCase()
      return typeMatch && (!term || text.includes(term))
    })
  }, [data, recordType, search])

  const setPreset = (months: number | 'ytd' | '30d') => {
    const end = today()
    let start: Date
    if (months === '30d') {
      const date = new Date()
      start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 29)
    } else if (months === 'ytd') {
      const date = new Date()
      start = new Date(date.getFullYear(), 0, 1)
    } else {
      const date = new Date(end + 'T00:00:00')
      start = new Date(date.getFullYear(), date.getMonth() - months + 1, 1)
    }
    setFromDate(isoDate(start))
    setToDate(end)
  }

  const exportReport = () => {
    if (!data) return
    const rows = [
      ['Date', 'Type', 'Description', 'Details', 'Amount', 'Currency', 'PHP equivalent', 'Notes'],
      ...data.records.map(record => [
        record.date, typeLabels[record.type], record.title, record.detail, String(record.amount),
        record.currency, record.amountPhp === null ? '' : String(record.amountPhp), record.notes,
      ]),
    ]
    downloadCsv(rows, 'pennyflow-report-' + fromDate + '-to-' + toDate + '.csv')
  }

  const periodLabel = dateLabel(fromDate) + ' – ' + dateLabel(toDate)
  const budgetOverCount = data?.budgets.filter(item => item.spentPhp > item.plannedPhp).length ?? 0

  return <div className="page-content reports-page">
    <div className="page-heading reports-heading">
      <div><p className="eyebrow">INSIGHTS</p><h1>Reports &amp; Analytics</h1><p className="page-description">Understand where money came from, where it went, and how your financial activity changed over time.</p></div>
      <div className="reports-heading-actions">
        <button className="button button-secondary" onClick={() => window.print()} disabled={!data || loading || refreshing}><Printer size={14}/> Print</button>
        <button className="button button-secondary" onClick={exportReport} disabled={!data || loading || refreshing || !data.records.length}><Download size={14}/> Export CSV</button>
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
      </div>
    </div>

    <section className="reports-filter panel">
      <div className="reports-filter-title"><div><CalendarDays size={16}/><strong>Report period</strong></div><span>{periodLabel}</span></div>
      <div className="reports-filter-fields">
        <label>From<input type="date" value={fromDate} max={toDate || undefined} onChange={event => setFromDate(event.target.value)}/></label>
        <label>To<input type="date" value={toDate} min={fromDate || undefined} max={today()} onChange={event => setToDate(event.target.value)}/></label>
        <div className="reports-presets">
          <button onClick={() => setPreset('30d')}>30 days</button>
          <button onClick={() => setPreset(3)}>3 months</button>
          <button onClick={() => setPreset(6)}>6 months</button>
          <button onClick={() => setPreset('ytd')}>Year to date</button>
        </div>
      </div>
    </section>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}

    <section className="report-metric-grid">
      <MetricCard title="Recorded income" value={loading ? '—' : peso(data?.incomePhp ?? 0)} helper="Actual income transactions · PHP equivalent" icon={<ArrowDownRight size={18}/>} tone="report-green"/>
      <MetricCard title="Expenses" value={loading ? '—' : peso(data?.expensesPhp ?? 0)} helper="Recorded expense transactions · PHP equivalent" icon={<ArrowUpRight size={18}/>} tone="report-orange"/>
      <MetricCard title="Income less expenses" value={loading ? '—' : peso(data?.operatingCashFlowPhp ?? 0)} helper="Operating cash flow · excludes debt and savings transfers" icon={<Wallet size={18}/>} tone="report-blue"/>
      <MetricCard title="Savings contributions" value={loading ? '—' : peso(data?.savingsContributionsPhp ?? 0)} helper="Transfers recorded toward savings goals" icon={<TrendingUp size={18}/>} tone="report-violet"/>
    </section>

    <section className="report-secondary-metrics">
      <article className="report-secondary-card panel"><span><Clock3 size={15}/></span><div><small>Tracked work time</small><strong>{loading ? '—' : formatDuration(data?.timesheetHours ?? 0)}</strong><em>{loading ? '' : peso(data?.timesheetEarningsPhp ?? 0) + ' estimated earnings'}</em></div></article>
      <article className="report-secondary-card panel"><span><TrendingDown size={15}/></span><div><small>Debt repayments</small>{loading ? <strong>—</strong> : data?.debtPaymentsByCurrency.length ? data.debtPaymentsByCurrency.map(item => <span className="report-debt-total" key={item.currency}><strong>{currencyAmount(item.total, item.currency)}</strong><small>Principal {currencyAmount(item.principal, item.currency)} · Interest {currencyAmount(item.interest, item.currency)} · Fees {currencyAmount(item.fees, item.currency)}</small></span>) : <strong>—</strong>}<em>Kept separate by currency</em></div></article>
      <article className="report-secondary-card panel"><span><CalendarDays size={15}/></span><div><small>Budget performance</small><strong>{loading ? '—' : peso(data?.budgetSpentPhp ?? 0) + ' / ' + peso(data?.budgetPlannedPhp ?? 0)}</strong><em>{loading ? '' : budgetOverCount + ' over-budget month/category plans'}</em></div></article>
    </section>

    <section className="report-main-grid">
      <article className="report-chart-panel panel">
        <div className="report-panel-heading"><div><h2>Monthly financial activity</h2><p>Income, expenses and savings contributions · PHP equivalent</p></div><span>{data?.trend.length ?? 0} months</span></div>
        <div className="report-chart">
          {loading ? <div className="report-loading"><RefreshCw className="spin" size={17}/> Loading report data...</div> : data?.trend.length ? <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.trend} margin={{ top: 10, right: 8, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f6"/>
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#8d99a9', fontSize: 9 }}/>
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9aa5b4', fontSize: 8 }} tickFormatter={compactPeso} width={60}/>
              <Tooltip formatter={(value) => peso(Number(value ?? 0))}/>
              <Legend wrapperStyle={{ fontSize: 9, paddingTop: 8 }}/>
              <Bar dataKey="incomePhp" name="Income" fill="#15966e" radius={[4, 4, 0, 0]} maxBarSize={28}/>
              <Bar dataKey="expensesPhp" name="Expenses" fill="#e5a34d" radius={[4, 4, 0, 0]} maxBarSize={28}/>
              <Bar dataKey="savingsPhp" name="Savings" fill="#7770c9" radius={[4, 4, 0, 0]} maxBarSize={28}/>
            </BarChart>
          </ResponsiveContainer> : <div className="report-empty">No transactions in this period.</div>}
        </div>
      </article>

      <article className="report-breakdown-panel panel">
        <div className="report-panel-heading"><div><h2>Expense breakdown</h2><p>Categories ranked by spending</p></div><strong>{loading ? '—' : peso(data?.expensesPhp ?? 0)}</strong></div>
        {loading ? <div className="report-loading"><RefreshCw className="spin" size={16}/></div> : <BreakdownList items={data?.expensesByCategory ?? []} emptyText="No expenses recorded in this period."/>}
      </article>
    </section>

    <section className="report-insight-grid">
      <article className="report-breakdown-panel panel">
        <div className="report-panel-heading"><div><h2>Income by source</h2><p>Where recorded income came from</p></div><strong>{loading ? '—' : String(data?.counts.income ?? 0)}</strong></div>
        {loading ? <div className="report-loading"><RefreshCw className="spin" size={16}/></div> : <BreakdownList items={data?.incomeBySource ?? []} emptyText="No income sources recorded in this period."/>}
      </article>
      <article className="report-budget-panel panel">
        <div className="report-panel-heading"><div><h2>Budget performance</h2><p>Monthly category budgets in the report period</p></div><strong>{loading ? '—' : String(data?.budgets.length ?? 0) + ' plans'}</strong></div>
        {loading ? <div className="report-loading"><RefreshCw className="spin" size={16}/></div> : !data?.budgets.length ? <div className="report-empty">No monthly budgets found in this period.</div> : <div className="report-budget-list">
          {[...data.budgets].sort((a, b) => b.utilizationPercent - a.utilizationPercent).slice(0, 8).map(item => <div className="report-budget-row" key={item.key}>
            <div className="report-budget-top"><span>{item.category} · {item.month}</span><strong className={item.remainingPhp < 0 ? 'is-over' : ''}>{peso(item.spentPhp)} / {peso(item.plannedPhp)}</strong></div>
            <div className="report-progress"><span style={{ width: Math.min(100, item.utilizationPercent) + '%', background: item.remainingPhp < 0 ? '#d96e5e' : item.color }}/></div>
            <small>{item.remainingPhp < 0 ? peso(Math.abs(item.remainingPhp)) + ' over budget' : peso(item.remainingPhp) + ' remaining'}</small>
          </div>)}
        </div>}
      </article>
    </section>

    <section className="report-activity panel">
      <div className="report-activity-heading"><div><h2>Financial activity</h2><p>Entries across income, expenses, debt, savings and estimated work earnings.</p></div><span>{loading ? '—' : filteredRecords.length + ' of ' + (data?.records.length ?? 0) + ' entries'}</span></div>
      <div className="report-activity-toolbar">
        <label className="report-search"><Search size={14}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search activity..."/></label>
        <select value={recordType} onChange={event => setRecordType(event.target.value)} aria-label="Filter activity type">
          <option value="all">All activity</option><option value="income">Income</option><option value="expense">Expenses</option><option value="debt_payment">Debt payments</option><option value="savings">Savings</option><option value="timesheet">Timesheet estimates</option>
        </select>
      </div>
      {loading ? <div className="report-loading"><RefreshCw size={16} className="spin"/> Loading activity...</div> : !filteredRecords.length ? <div className="report-empty">No activity matches this filter.</div> : <>
        <div className="report-table-wrap"><table className="report-table">
          <thead><tr><th>Date</th><th>Type</th><th>Description</th><th>Details</th><th>Amount</th><th>PHP equivalent</th></tr></thead>
          <tbody>{filteredRecords.slice(0, 100).map(record => <tr key={record.id}>
            <td>{dateLabel(record.date)}</td><td><RecordTypePill type={record.type}/></td><td><strong>{record.title}</strong></td><td>{record.detail}</td>
            <td className={record.type === 'income' ? 'report-amount-positive' : record.type === 'expense' || record.type === 'debt_payment' || record.type === 'savings' ? 'report-amount-negative' : ''}>{recordAmount(record)}</td>
            <td>{record.amountPhp === null ? 'Not converted' : peso(record.amountPhp)}</td>
          </tr>)}</tbody>
        </table></div>
        {filteredRecords.length > 100 && <p className="report-table-note">Showing the latest 100 matching entries. CSV export includes all entries in the selected period.</p>}
      </>}
    </section>
    <p className="report-footnote">Timesheet earnings are estimates from recorded hours, not confirmed payments. Debt payments are displayed in their original currency because the debt ledger does not store a historical PHP exchange rate. Savings contributions are transfers to goals and are shown separately from expenses.</p>
  </div>
}
