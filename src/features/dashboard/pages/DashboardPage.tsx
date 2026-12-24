import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import {
  Activity, ArrowDownLeft, ArrowUpRight, CalendarDays, Check, ChevronRight,
  CircleDollarSign, Clock3, CreditCard, PiggyBank, Plus, RefreshCw, TrendingUp, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import { getDashboardOverview, getDashboardQuickEntryOptions } from '../services/dashboardService'
import type { DashboardOverview, DashboardQuickEntryOptions } from '../types/dashboard.types'
import { createIncomeEntry } from '../../income/services/incomeService'
import type { IncomeEntryInput } from '../../income/types/income.types'
import { createExpenseTransaction } from '../../expenses/services/expenseService'
import type { ExpenseTransactionInput } from '../../expenses/types/expense.types'

const money = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(value)
const exactMoney = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
const today = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('en-PH', { day: '2-digit', month: 'short' }).format(new Date(`${value}T00:00:00`))
const monthLabel = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(`${value}-01T00:00:00`))

function MetricCard({ title, value, helper, tone, icon, trend }: {
  title: string; value: string; helper: string; tone: string; icon: ReactNode; trend?: string
}) {
  return <article className="metric-card panel">
    <div className="metric-top"><span className={`metric-icon metric-${tone}`}>{icon}</span><span className="metric-period">SELECTED MONTH</span></div>
    <p className="metric-label">{title}</p><strong className="metric-value">{value}</strong>
    <div className="metric-bottom"><span>{helper}</span>{trend && <span className="metric-trend"><TrendingUp size={12}/>{trend}</span>}</div>
  </article>
}

export function DashboardPage() {
  const navigate = useNavigate()
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<DashboardOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [quickEntryOptions, setQuickEntryOptions] = useState<DashboardQuickEntryOptions | null>(null)
  const [optionsLoading, setOptionsLoading] = useState(false)
  const [kind, setKind] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('PHP')
  const [exchangeRateToPhp, setExchangeRateToPhp] = useState('1')
  const [date, setDate] = useState(today)
  const [description, setDescription] = useState('')
  const [merchant, setMerchant] = useState('')
  const [incomeSourceId, setIncomeSourceId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try { setData(await getDashboardOverview(selectedMonth)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load your financial overview.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [selectedMonth])

  useEffect(() => { void load() }, [load, refreshKey])

  const openQuickAdd = (nextKind: 'income' | 'expense' = 'expense') => {
    setKind(nextKind)
    setAmount('')
    setCurrency('PHP')
    setExchangeRateToPhp('1')
    setDate(selectedMonth === today().slice(0, 7) ? today() : `${selectedMonth}-01`)
    setDescription('')
    setMerchant('')
    setIncomeSourceId('')
    setCategoryId('')
    setReferenceNumber('')
    setFormError('')
    setQuickAddOpen(true)
    if (!quickEntryOptions && !optionsLoading) {
      setOptionsLoading(true)
      void getDashboardQuickEntryOptions()
        .then(setQuickEntryOptions)
        .catch(cause => setFormError(cause instanceof Error ? cause.message : 'Unable to load your income sources and expense categories.'))
        .finally(() => setOptionsLoading(false))
    }
  }

  const cashFlowNet = (data?.income ?? 0) - (data?.expenses ?? 0) - (data?.debtPaid ?? 0)
  const budgetTotal = useMemo(() => (data?.budgets ?? []).reduce((sum, item) => sum + item.planned, 0), [data])
  const spentTotal = useMemo(() => (data?.budgets ?? []).reduce((sum, item) => sum + item.spent, 0), [data])

  const submitQuickAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setSaving(true)
    try {
      if (kind === 'income') {
        const input: IncomeEntryInput = {
          incomeSourceId: incomeSourceId || null,
          amount: Number(amount),
          currency,
          exchangeRateToPhp: Number(exchangeRateToPhp),
          receivedDate: date,
          description,
          referenceNumber,
        }
        await createIncomeEntry(input)
      } else {
        const input: ExpenseTransactionInput = {
          categoryId: categoryId || null,
          amount: Number(amount),
          currency,
          exchangeRateToPhp: Number(exchangeRateToPhp),
          transactionDate: date,
          merchant,
          description,
        }
        await createExpenseTransaction(input)
      }
      setQuickAddOpen(false)
      setAmount('')
      setDescription('')
      setMerchant('')
      setIncomeSourceId('')
      setCategoryId('')
      setReferenceNumber('')
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to save this transaction.')
    } finally {
      setSaving(false)
    }
  }

  return <div className="page-content dashboard-page">
    <div className="page-heading dashboard-heading">
      <div><p className="eyebrow">YOUR FINANCIAL OVERVIEW</p><h1>Good morning. Here's your money at a glance.</h1><p className="page-description">A clear picture of your finances for {monthLabel(selectedMonth)}.</p></div>
      <div className="heading-actions">
        <button className="button button-secondary refresh-button" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-primary" onClick={() => openQuickAdd('expense')}><Plus size={16}/> Add transaction</button>
      </div>
    </div>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}

    <section className="metric-grid">
      <MetricCard title="Total income" value={loading ? '—' : money(data?.income ?? 0)} helper="Money received this month" tone="blue" icon={<ArrowDownLeft size={19}/>} />
      <MetricCard title="Total expenses" value={loading ? '—' : money(data?.expenses ?? 0)} helper="Recorded spending this month" tone="orange" icon={<ArrowUpRight size={19}/>}/>
      <MetricCard title="Outstanding debt" value={loading ? '—' : money(data?.debtBalance ?? 0)} helper="Remaining across active debts" tone="violet" icon={<CreditCard size={18}/>}/>
      <MetricCard title="Savings contributions" value={loading ? '—' : money(data?.savings ?? 0)} helper="Added to goals this month" tone="green" icon={<CircleDollarSign size={19}/>}/>
    </section>

    <section className="dashboard-grid">
      <article className="panel chart-panel">
        <div className="panel-heading"><div><h2>Cash flow</h2><p>Income compared with expenses · last 6 months</p></div><span className="chart-period-pill"><Activity size={12}/> Monthly</span></div>
        <div className="chart-legend"><span><i className="legend-income"/>Income</span><span><i className="legend-expense"/>Expenses</span></div>
        <div className="chart-wrap">
          {loading ? <div className="chart-loading"><span className="loading-spinner"/>Loading cash flow...</div> : <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.cashFlow ?? []} margin={{ top: 10, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2878e8" stopOpacity={0.22}/><stop offset="95%" stopColor="#2878e8" stopOpacity={0.015}/></linearGradient>
                <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e5a34d" stopOpacity={0.18}/><stop offset="95%" stopColor="#e5a34d" stopOpacity={0.01}/></linearGradient>
              </defs>
              <CartesianGrid stroke="#edf1f6" strokeDasharray="3 5" vertical={false}/>
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#8e9aac', fontSize: 11 }} dy={10}/>
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#9aa5b4', fontSize: 10 }} tickFormatter={value => value >= 1000 ? `₱${Math.round(value / 1000)}k` : `₱${value}`} width={54}/>
              <Tooltip contentStyle={{ border: '1px solid #e8edf4', borderRadius: 12, boxShadow: '0 8px 25px #1c2f4a12', fontSize: 12 }} formatter={(value, name) => [exactMoney(Number(value)), name === 'income' ? 'Income' : 'Expenses']} labelStyle={{ color: '#34445a', fontWeight: 700, marginBottom: 5 }}/>
              <Area type="monotone" dataKey="income" name="income" stroke="#2878e8" strokeWidth={2.5} fill="url(#incomeFill)" activeDot={{ r: 5, strokeWidth: 0 }} dot={false}/>
              <Area type="monotone" dataKey="expenses" name="expenses" stroke="#e5a34d" strokeWidth={2.5} fill="url(#expenseFill)" activeDot={{ r: 5, strokeWidth: 0 }} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>}
        </div>
        <div className="chart-footnote"><span>Interactive chart · Hover a point to inspect totals</span><span>PHP</span></div>
      </article>

      <article className="panel budget-panel">
        <div className="panel-heading"><div><h2>Budget performance</h2><p>Planned against actual spending</p></div><span className="budget-month-tag">{monthLabel(selectedMonth).split(' ')[0]}</span></div>
        {loading ? <div className="empty-state">Loading budget allocations...</div> : data?.budgets.length ? <>
          <div className="budget-summary"><div><span>Total planned</span><strong>{exactMoney(budgetTotal)}</strong></div><div><span>Spent so far</span><strong>{exactMoney(spentTotal)}</strong></div></div>
          <div className="budget-list">{data.budgets.map(item => {
            const percent = item.planned > 0 ? item.spent / item.planned * 100 : 0
            const over = percent > 100
            return <div className="budget-row" key={item.id}>
              <div className="budget-row-top"><span className="budget-category"><i style={{ background: item.color }}/>{item.name}</span><strong className={over ? 'amount-negative' : ''}>{exactMoney(item.spent)}</strong></div>
              <div className="progress-track"><span className={over ? 'progress-over' : ''} style={{ width: `${Math.min(percent, 100)}%`, background: over ? '#dc765d' : item.color }}/></div>
              <div className="budget-row-bottom"><span>{Math.round(percent)}% used{over ? ' · Over budget' : ''}</span><span>of {exactMoney(item.planned)}</span></div>
            </div>
          })}</div>
        </> : <div className="budget-empty"><span><CalendarDays size={20}/></span><strong>No budget set for this month</strong><p>Create category budgets to track your spending against a plan.</p><button className="text-action" onClick={() => navigate('/expenses')}>Set up a budget <ChevronRight size={14}/></button></div>}
      </article>
    </section>

    <section className="bottom-grid">
      <article className="panel transactions-panel">
        <div className="panel-heading"><div><h2>Recent activity</h2><p>Latest transactions for {monthLabel(selectedMonth)}</p></div><button className="subtle-action" onClick={() => navigate('/expenses')}>View activity <ChevronRight size={14}/></button></div>
        {loading ? <div className="empty-state">Loading activity...</div> : data?.recent.length ? <div className="transaction-list">{data.recent.map(item => <div className="transaction-row" key={item.id}>
          <div className={`transaction-icon transaction-${item.kind}`}>{item.kind === 'income' ? <ArrowDownLeft size={17}/> : item.kind === 'debt' ? <CreditCard size={16}/> : item.kind === 'savings' ? <PiggyBank size={16}/> : <ArrowUpRight size={17}/>}</div>
          <div className="transaction-copy"><strong>{item.title}</strong><span>{item.subtitle} <i/> {dateLabel(item.date)}</span></div>
          <strong className={item.amount >= 0 ? 'amount-positive' : 'amount-negative'}>{item.amount >= 0 ? '+' : '−'}{exactMoney(Math.abs(item.amount))}</strong>
        </div>)}</div> : <div className="empty-state"><span className="empty-state-icon"><CircleDollarSign size={21}/></span><strong>No activity yet</strong><p>Transactions you add will appear here.</p><button className="text-action" onClick={() => openQuickAdd('expense')}>Add your first transaction <ChevronRight size={14}/></button></div>}
      </article>

      <article className="panel insight-panel">
        <div className="panel-heading"><div><h2>Monthly snapshot</h2><p>Your financial pulse</p></div><span className="snapshot-icon"><Activity size={16}/></span></div>
        <div className="snapshot-highlight"><span>Net cash flow</span><strong className={cashFlowNet >= 0 ? 'amount-positive' : 'amount-negative'}>{loading ? '—' : exactMoney(cashFlowNet)}</strong><small>Income less expenses and debt payments</small></div>
        <div className="snapshot-row"><span>Debt payments</span><strong>{loading ? '—' : exactMoney(data?.debtPaid ?? 0)}</strong></div>
        <div className="snapshot-row"><span>Timesheet earnings <small>estimated</small></span><strong>{loading ? '—' : exactMoney(data?.timesheetEarnings ?? 0)}</strong></div>
        <div className="snapshot-row"><span>Hours worked</span><strong>{loading ? '—' : `${Math.floor((data?.timesheetMinutes ?? 0) / 60)}h ${(data?.timesheetMinutes ?? 0) % 60}m`}</strong></div>
        <div className="snapshot-footer"><Clock3 size={13}/> Timesheet earnings are estimates and are not counted as received income.</div>
      </article>
    </section>
    <p className="dashboard-footnote">PennyFlow · Your money, in flow.</p>

    {quickAddOpen && <div className="modal-overlay dashboard-quick-entry-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setQuickAddOpen(false) }}>
      <section className="quick-add-modal dashboard-quick-entry" role="dialog" aria-modal="true" aria-labelledby="quick-add-title">
        <div className="modal-heading dashboard-quick-entry-heading">
          <div><p className="eyebrow">QUICK ENTRY</p><h2 id="quick-add-title">Add a transaction</h2><p>Save directly to your {kind === 'income' ? 'income' : 'expense'} ledger.</p></div>
          <button className="icon-button" onClick={() => setQuickAddOpen(false)} aria-label="Close"><X size={19}/></button>
        </div>
        <form className="quick-add-form dashboard-quick-entry-form" onSubmit={submitQuickAdd}>
          <div className="transaction-type-switch" role="group" aria-label="Transaction type">
            <button type="button" className={kind === 'expense' ? 'selected expense-selected' : ''} onClick={() => { setKind('expense'); setFormError('') }}><ArrowUpRight size={15}/> Expense</button>
            <button type="button" className={kind === 'income' ? 'selected income-selected' : ''} onClick={() => { setKind('income'); setFormError('') }}><ArrowDownLeft size={15}/> Income</button>
          </div>
          {optionsLoading && <div className="quick-entry-loading"><span className="loading-spinner"/> Loading your ledger options...</div>}
          {kind === 'income' ? <label>Income source
            <select value={incomeSourceId} onChange={event => {
              const sourceId = event.target.value
              const source = quickEntryOptions?.incomeSources.find(item => item.id === sourceId)
              setIncomeSourceId(sourceId)
              if (source) {
                setCurrency(source.currency)
                setExchangeRateToPhp(source.currency === 'PHP' ? '1' : '')
              }
            }}>
              <option value="">Unassigned income</option>
              {(quickEntryOptions?.incomeSources ?? []).map(source => <option key={source.id} value={source.id}>{source.name} · {source.currency}</option>)}
            </select>
          </label> : <label>Expense category
            <select value={categoryId} onChange={event => setCategoryId(event.target.value)}>
              <option value="">Uncategorized</option>
              {(quickEntryOptions?.expenseCategories ?? []).map(category => <option key={category.id} value={category.id}>{category.name} · {category.category_group}</option>)}
            </select>
          </label>}
          <div className="form-two-columns quick-entry-primary-fields">
            <label>Amount
              <span className="amount-input-wrap"><span>{currency}</span><input type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(event.target.value)} placeholder="0.00" required autoFocus/></span>
            </label>
            <label>Currency
              <select value={currency} onChange={event => {
                setCurrency(event.target.value)
                setExchangeRateToPhp(event.target.value === 'PHP' ? '1' : '')
              }}>
                {['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY'].map(code => <option key={code} value={code}>{code}</option>)}
              </select>
            </label>
          </div>
          <div className="form-two-columns">
            <label>{kind === 'income' ? 'Date received' : 'Transaction date'}<input type="date" value={date} onChange={event => setDate(event.target.value)} required/></label>
            <label>Exchange rate to PHP<input type="number" min="0.000001" step="0.000001" value={exchangeRateToPhp} onChange={event => setExchangeRateToPhp(event.target.value)} placeholder="Enter rate" required disabled={currency === 'PHP'}/></label>
          </div>
          {currency !== 'PHP' && <p className="quick-entry-fx-note">Enter the exchange rate used for this transaction. {amount && Number(exchangeRateToPhp) > 0 && Number.isFinite(Number(amount)) ? <>PHP equivalent: <strong>{exactMoney(Number(amount) * Number(exchangeRateToPhp))}</strong></> : 'The PHP equivalent is stored with the ledger entry.'}</p>}
          {kind === 'income' ? <>
            <label>Description <span className="quick-entry-optional">Optional</span><input value={description} onChange={event => setDescription(event.target.value)} placeholder="e.g. Monthly salary, freelance payment"/></label>
            <label>Reference number <span className="quick-entry-optional">Optional</span><input value={referenceNumber} onChange={event => setReferenceNumber(event.target.value)} placeholder="Bank reference or transaction ID"/></label>
          </> : <>
            <label>Merchant <span className="quick-entry-optional">Optional</span><input value={merchant} onChange={event => setMerchant(event.target.value)} placeholder="e.g. Grocery store, utility provider"/></label>
            <label>Description <span className="quick-entry-optional">Optional</span><input value={description} onChange={event => setDescription(event.target.value)} placeholder="What was this expense for?"/></label>
          </>}
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <div className="modal-actions">
            <button type="button" className="button button-secondary" onClick={() => setQuickAddOpen(false)}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={saving || optionsLoading}>{saving ? 'Saving...' : <><Check size={15}/> Save {kind}</>}</button>
          </div>
        </form>
      </section>
    </div>}
  </div>
}
