import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  AlertCircle, ArrowUpRight, CalendarDays, CreditCard, Edit3, HandCoins,
  Plus, RefreshCw, Search, ShieldCheck, Trash2, Wallet, X,
} from 'lucide-react'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createDebt, createDebtPayment, deleteDebtPayment, getDebtOverview, saveDebtPlan, updateDebt,
} from '../services/debtService'
import type {
  CurrencyTotal, Debt, DebtInput, DebtOverview, DebtPayment, DebtPaymentInput,
  DebtPlan, DebtPlanInput, DebtStatus,
} from '../types/debt.types'
import './DebtPage.css'

type DebtTab = 'portfolio' | 'plan' | 'payments'
const STATUS_OPTIONS: { value: DebtStatus; label: string }[] = [
  { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' },
  { value: 'paid_off', label: 'Paid off' }, { value: 'closed', label: 'Closed' },
]
const today = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
const monthStart = (month: string) => month + '-01'
const monthTitle = (month: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00'))
const dateTitle = (value: string | null | undefined) => value
  ? new Intl.DateTimeFormat('en-PH', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value + 'T00:00:00'))
  : 'Not set'
const money = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return currency + ' ' + value.toLocaleString('en-PH', { maximumFractionDigits: 2 }) }
}
const statusLabel = (status: string) => STATUS_OPTIONS.find(item => item.value === status)?.label ?? status
const paymentStatusLabel = (status: string) => ({
  paid: 'Minimum met', partial: 'Partially paid', unpaid: 'Unpaid', no_minimum: 'No minimum', unplanned: 'Not planned',
}[status] ?? status)
const emptyDebtForm = (): DebtInput => ({
  creditorName: '', debtName: '', currency: 'PHP', openingBalance: 0, openedOn: today(),
  annualInterestRate: 0, minimumMonthlyPayment: 0, extraPaymentTarget: 0, dueDay: null, status: 'active', notes: '',
})
function dueDateForMonth(month: string, day: number | null) {
  if (!day) return null
  const parts = month.split('-').map(Number)
  const lastDay = new Date(parts[0], parts[1], 0).getDate()
  return [parts[0], String(parts[1]).padStart(2, '0'), String(Math.min(day, lastDay)).padStart(2, '0')].join('-')
}
const emptyPlanForm = (debt: Debt, month: string): DebtPlanInput => ({
  debtId: debt.id, monthStart: monthStart(month), minimumDue: debt.minimum_monthly_payment,
  extraTarget: debt.extra_payment_target, dueDate: dueDateForMonth(month, debt.due_day), notes: '',
})
const emptyPaymentForm = (debt: Debt, plan: DebtPlan | undefined, month: string): DebtPaymentInput => ({
  debtId: debt.id, debtMonthlyPlanId: plan?.id ?? null,
  paymentDate: month === today().slice(0, 7) ? today() : monthStart(month),
  principalPaid: 0, interestPaid: 0, feesPaid: 0, referenceNumber: '', notes: '',
})
function CurrencyLines({ items }: { items: CurrencyTotal[] }) {
  return items.length
    ? <div className="debt-currency-lines">{items.map(item => <span key={item.currency}>{money(item.amount, item.currency)}</span>)}</div>
    : <strong className="debt-empty-amount">—</strong>
}
function MetricCard({ title, helper, tone, icon, children }: {
  title: string; helper: string; tone: string; icon: ReactNode; children: ReactNode
}) {
  return <article className="debt-metric panel">
    <div className="debt-metric-top"><span className={'debt-metric-icon ' + tone}>{icon}</span><span className="debt-metric-period">DEBT CENTER</span></div>
    <p>{title}</p>{children}<small>{helper}</small>
  </article>
}
function StatusPill({ status }: { status: string }) {
  return <span className={'debt-status-pill debt-status-' + status}>{statusLabel(status)}</span>
}
function ModalShell({ title, description, onClose, children, small = false }: {
  title: string; description: string; onClose: () => void; children: ReactNode; small?: boolean
}) {
  return <div className="debt-modal-overlay" role="presentation">
    <section className={'debt-modal' + (small ? ' debt-modal-small' : '')} role="dialog" aria-modal="true" aria-label={title}>
      <div className="debt-modal-heading"><div><h2>{title}</h2><p>{description}</p></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17}/></button>
      </div>
      {children}
    </section>
  </div>
}

export function DebtPage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<DebtOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTab, setActiveTab] = useState<DebtTab>('portfolio')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [debtModalOpen, setDebtModalOpen] = useState(false)
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null)
  const [debtForm, setDebtForm] = useState<DebtInput>(emptyDebtForm)
  const [debtSaving, setDebtSaving] = useState(false)
  const [debtFormError, setDebtFormError] = useState('')

  const [planModalOpen, setPlanModalOpen] = useState(false)
  const [planDebt, setPlanDebt] = useState<Debt | null>(null)
  const [planForm, setPlanForm] = useState<DebtPlanInput | null>(null)
  const [planSaving, setPlanSaving] = useState(false)
  const [planError, setPlanError] = useState('')

  const [paymentModalOpen, setPaymentModalOpen] = useState(false)
  const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null)
  const [paymentForm, setPaymentForm] = useState<DebtPaymentInput | null>(null)
  const [paymentSaving, setPaymentSaving] = useState(false)
  const [paymentError, setPaymentError] = useState('')

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try { setData(await getDebtOverview(selectedMonth)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load debt information.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [selectedMonth])
  useEffect(() => { void load() }, [load, refreshKey])

  const plansByDebt = useMemo(() => new Map((data?.plans ?? []).map(plan => [plan.debt_id, plan])), [data])
  const filteredDebts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.debts ?? []).filter(debt => {
      const matchesStatus = statusFilter === 'all' || debt.status === statusFilter
      const text = [debt.creditor_name, debt.debt_name, debt.currency].join(' ').toLowerCase()
      return matchesStatus && (!term || text.includes(term))
    })
  }, [data, search, statusFilter])
  const filteredPayments = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.payments ?? []).filter(payment => {
      const text = [payment.creditor_name, payment.debt_name, payment.reference_number, payment.notes, payment.currency]
        .filter(Boolean).join(' ').toLowerCase()
      return !term || text.includes(term)
    })
  }, [data, search])

  const openNewDebt = () => {
    setEditingDebt(null); setDebtForm(emptyDebtForm()); setDebtFormError(''); setMutationError(''); setDebtModalOpen(true)
  }
  const openEditDebt = (debt: Debt) => {
    setEditingDebt(debt)
    setDebtForm({
      creditorName: debt.creditor_name, debtName: debt.debt_name, currency: debt.currency,
      openingBalance: debt.opening_balance, openedOn: debt.opened_on, annualInterestRate: debt.annual_interest_rate,
      minimumMonthlyPayment: debt.minimum_monthly_payment, extraPaymentTarget: debt.extra_payment_target,
      dueDay: debt.due_day, status: debt.status, notes: debt.notes ?? '',
    })
    setDebtFormError(''); setMutationError(''); setDebtModalOpen(true)
  }
  const openPlan = (debt: Debt) => {
    const existing = plansByDebt.get(debt.id)
    setPlanDebt(debt)
    setPlanForm(existing ? {
      debtId: debt.id, monthStart: monthStart(selectedMonth), minimumDue: existing.minimum_due,
      extraTarget: existing.extra_target, dueDate: existing.due_date, notes: existing.notes ?? '',
    } : emptyPlanForm(debt, selectedMonth))
    setPlanError(''); setMutationError(''); setPlanModalOpen(true)
  }
  const openPayment = (debt: Debt) => {
    setPaymentDebt(debt); setPaymentForm(emptyPaymentForm(debt, plansByDebt.get(debt.id), selectedMonth))
    setPaymentError(''); setMutationError(''); setPaymentModalOpen(true)
  }
  const handleDebtSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setDebtSaving(true); setDebtFormError('')
    try {
      if (editingDebt) await updateDebt(editingDebt.id, debtForm)
      else await createDebt(debtForm)
      setDebtModalOpen(false); setRefreshKey(value => value + 1)
    } catch (cause) { setDebtFormError(cause instanceof Error ? cause.message : 'Unable to save debt.') }
    finally { setDebtSaving(false) }
  }
  const handlePlanSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!planForm) return
    setPlanSaving(true); setPlanError('')
    try { await saveDebtPlan(planForm); setPlanModalOpen(false); setRefreshKey(value => value + 1) }
    catch (cause) { setPlanError(cause instanceof Error ? cause.message : 'Unable to save monthly plan.') }
    finally { setPlanSaving(false) }
  }
  const handlePaymentSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!paymentForm) return
    setPaymentSaving(true); setPaymentError('')
    try {
      await createDebtPayment(paymentForm); setPaymentModalOpen(false); setActiveTab('payments'); setRefreshKey(value => value + 1)
    } catch (cause) { setPaymentError(cause instanceof Error ? cause.message : 'Unable to record payment.') }
    finally { setPaymentSaving(false) }
  }
  const handleDeletePayment = async (payment: DebtPayment) => {
    const label = payment.creditor_name + ' - ' + payment.debt_name
    if (!window.confirm('Delete the payment of ' + money(payment.total_amount, payment.currency) + ' for ' + label + '? The debt balance and monthly progress will be recalculated.')) return
    setMutationError('')
    try { await deleteDebtPayment(payment.id); setRefreshKey(value => value + 1) }
    catch (cause) { setMutationError(cause instanceof Error ? cause.message : 'Unable to delete payment.') }
  }

  const selectedPlans = data?.plans ?? []
  const planDebts = (data?.debts ?? []).filter(debt => debt.status === 'active' || debt.status === 'paused')
  const planSearch = search.trim().toLowerCase()
  const visiblePlanDebts = planDebts.filter(debt => !planSearch || [debt.creditor_name, debt.debt_name, debt.currency].join(' ').toLowerCase().includes(planSearch))
  const paymentMonthLabel = monthTitle(selectedMonth)

  return <div className="page-content debt-page">
    <div className="page-heading debt-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Debt Center</h1><p className="page-description">Track every balance, set a repayment plan, and record where each payment goes.</p></div>
      <div className="debt-heading-actions">
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-primary" onClick={openNewDebt}><Plus size={16}/> Add debt</button>
      </div>
    </div>
    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss error"><X size={14}/></button></div>}

    <section className="debt-metric-grid">
      <MetricCard title="Outstanding principal" helper="Active and paused debts · grouped by currency" tone="debt-blue" icon={<Wallet size={19}/>}>
        {loading ? <strong>—</strong> : <CurrencyLines items={data?.outstandingByCurrency ?? []}/>}
      </MetricCard>
      <MetricCard title="Paid this month" helper={paymentMonthLabel + ' · all recorded payment components'} tone="debt-green" icon={<HandCoins size={19}/>}>
        {loading ? <strong>—</strong> : <CurrencyLines items={data?.paidThisMonthByCurrency ?? []}/>}
      </MetricCard>
      <MetricCard title="Minimums remaining" helper="Unpaid minimum due across this month's plans" tone="debt-orange" icon={<CalendarDays size={19}/>}>
        {loading ? <strong>—</strong> : <CurrencyLines items={data?.minimumRemainingByCurrency ?? []}/>}
      </MetricCard>
      <MetricCard title="Active debts" helper="Accounts currently in repayment" tone="debt-violet" icon={<CreditCard size={19}/>}>
        <strong className="debt-metric-number">{loading ? '—' : String(data?.activeDebtCount ?? 0)}</strong>
        <span className="debt-metric-subvalue">{loading ? '' : String(data?.debts.length ?? 0) + ' total accounts'}</span>
      </MetricCard>
    </section>

    <section className="debt-insight-strip">
      <span className="debt-insight-icon"><ShieldCheck size={17}/></span>
      <div><strong>Keep principal and interest separate.</strong><p>Only the principal portion reduces your outstanding balance. Interest and fees are tracked as part of the payment, not as principal reduction.</p></div>
      <span className="debt-insight-period">{paymentMonthLabel.toUpperCase()}</span>
    </section>

    <section className="debt-workspace panel">
      <div className="debt-workspace-heading">
        <div><p className="eyebrow">YOUR DEBT WORKSPACE</p><h2>Repayment overview</h2><p>Manage your accounts and monthly payment activity.</p></div>
        <div className="debt-heading-context"><CalendarDays size={14}/>{paymentMonthLabel}</div>
      </div>
      <div className="debt-tabs" role="tablist" aria-label="Debt sections">
        <button role="tab" aria-selected={activeTab === 'portfolio'} className={activeTab === 'portfolio' ? 'active' : ''} onClick={() => setActiveTab('portfolio')}><CreditCard size={14}/> Portfolio <span>{data?.debts.length ?? 0}</span></button>
        <button role="tab" aria-selected={activeTab === 'plan'} className={activeTab === 'plan' ? 'active' : ''} onClick={() => setActiveTab('plan')}><CalendarDays size={14}/> Monthly plan <span>{selectedPlans.length}</span></button>
        <button role="tab" aria-selected={activeTab === 'payments'} className={activeTab === 'payments' ? 'active' : ''} onClick={() => setActiveTab('payments')}><HandCoins size={14}/> Payments <span>{data?.monthPaymentCount ?? 0}</span></button>
      </div>
      <div className="debt-toolbar">
        <label className="debt-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={activeTab === 'payments' ? 'Search creditor, debt, reference...' : 'Search creditor or debt...'}/></label>
        {activeTab === 'portfolio' && <label className="debt-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>}
        {activeTab === 'plan' && <span className="debt-toolbar-note">Plans for {paymentMonthLabel}</span>}
        {activeTab === 'payments' && <span className="debt-toolbar-note">Recent 6 months</span>}
      </div>
      {loading ? <div className="debt-state"><RefreshCw size={19} className="spin"/><span>Loading debt information...</span></div> : <>
        {activeTab === 'portfolio' && <div className="debt-portfolio-grid">
          {filteredDebts.map(debt => {
            const plan = plansByDebt.get(debt.id)
            const progress = Math.min(100, Math.max(0, debt.repayment_progress))
            return <article className="debt-account-card" key={debt.id}>
              <div className="debt-account-top"><span className="debt-account-icon"><CreditCard size={18}/></span>
                <div className="debt-account-actions"><StatusPill status={debt.status}/><button className="icon-button" onClick={() => openEditDebt(debt)} aria-label={'Edit ' + debt.debt_name}><Edit3 size={14}/></button></div>
              </div>
              <p className="debt-creditor">{debt.creditor_name}</p><h3>{debt.debt_name}</h3>
              <div className="debt-balance-row"><span>Outstanding principal</span><strong>{money(debt.remaining_balance, debt.currency)}</strong></div>
              <div className="debt-progress-track"><span style={{ width: progress + '%' }}/></div>
              <div className="debt-progress-meta"><span>{progress.toFixed(1)}% repaid</span><span>Started {dateTitle(debt.opened_on)}</span></div>
              <div className="debt-account-details">
                <div><small>Original balance</small><strong>{money(debt.opening_balance, debt.currency)}</strong></div>
                <div><small>Interest rate</small><strong>{debt.annual_interest_rate.toFixed(2)}% p.a.</strong></div>
                <div><small>Minimum / month</small><strong>{money(debt.minimum_monthly_payment, debt.currency)}</strong></div>
                <div><small>Due day</small><strong>{debt.due_day ? 'Day ' + debt.due_day : 'Not set'}</strong></div>
              </div>
              <div className="debt-account-footer"><span className={plan ? 'debt-plan-state is-planned' : 'debt-plan-state'}>{plan ? 'Plan set for this month' : 'No plan for this month'}</span>
                <button className="debt-text-button" onClick={() => openPlan(debt)}>{plan ? 'Edit plan' : 'Set plan'} <ArrowUpRight size={13}/></button>
              </div>
            </article>
          })}
          {!filteredDebts.length && <div className="debt-empty-state"><span><CreditCard size={21}/></span><strong>{data?.debts.length ? 'No matching debts' : 'No debts added yet'}</strong><p>{data?.debts.length ? 'Try another search or status filter.' : 'Add your first debt account to begin tracking balances and repayments.'}</p>{!data?.debts.length && <button className="button button-primary" onClick={openNewDebt}><Plus size={15}/> Add your first debt</button>}</div>}
        </div>}
        {activeTab === 'plan' && <div className="debt-plan-list">
          {!planDebts.length && <div className="debt-empty-state"><span><CalendarDays size={21}/></span><strong>No active debt accounts</strong><p>Add an account and it will appear here for monthly planning.</p></div>}
          {visiblePlanDebts.map(debt => {
            const plan = plansByDebt.get(debt.id)
            const dueDate = plan?.due_date ?? dueDateForMonth(selectedMonth, debt.due_day)
            const remaining = plan ? plan.minimum_remaining : debt.minimum_monthly_payment
            return <article className="debt-plan-row" key={debt.id}>
              <div className="debt-plan-identity"><span className="debt-plan-avatar"><CreditCard size={16}/></span><div><strong>{debt.creditor_name}</strong><small>{debt.debt_name} · {debt.currency}</small></div></div>
              <div className="debt-plan-figures">
                <div><small>Minimum due</small><strong>{money(plan?.minimum_due ?? debt.minimum_monthly_payment, debt.currency)}</strong></div>
                <div><small>Extra target</small><strong>{money(plan?.extra_target ?? debt.extra_payment_target, debt.currency)}</strong></div>
                <div><small>Paid toward minimum</small><strong>{money(plan?.amount_paid ?? 0, debt.currency)}</strong></div>
                <div><small>Minimum remaining</small><strong>{money(remaining, debt.currency)}</strong></div>
              </div>
              <div className="debt-plan-status"><span className="debt-due-date"><CalendarDays size={12}/>{dateTitle(dueDate)}</span><span className={'debt-payment-status debt-payment-' + (plan?.payment_status ?? 'unplanned')}>{paymentStatusLabel(plan?.payment_status ?? 'unplanned')}</span></div>
              <div className="debt-plan-actions"><button className="button button-secondary button-compact" onClick={() => openPlan(debt)}>{plan ? 'Edit plan' : 'Set plan'}</button><button className="button button-primary button-compact" onClick={() => openPayment(debt)}><Plus size={13}/> Record</button></div>
            </article>
          })}
          {planDebts.length > 0 && visiblePlanDebts.length === 0 && <div className="debt-empty-state"><span><Search size={21}/></span><strong>No matching debt accounts</strong><p>Try another search term.</p></div>}
          <div className="debt-plan-footnote"><AlertCircle size={14}/><span>Payment status is calculated against the plan's minimum due. Extra target is a planning amount and does not automatically change the minimum due.</span></div>
        </div>}
        {activeTab === 'payments' && <div className="debt-payment-list">
          {filteredPayments.map(payment => <article className="debt-payment-row" key={payment.id}>
            <span className="debt-payment-icon"><HandCoins size={16}/></span>
            <div className="debt-payment-main"><strong>{payment.creditor_name} · {payment.debt_name}</strong><small>{dateTitle(payment.payment_date)}{payment.reference_number ? ' · Ref ' + payment.reference_number : ''}</small></div>
            <div className="debt-payment-breakdown"><span>Principal {money(payment.principal_paid, payment.currency)}</span><span>Interest {money(payment.interest_paid, payment.currency)}</span><span>Fees {money(payment.fees_paid, payment.currency)}</span></div>
            <strong className="debt-payment-total">{money(payment.total_amount, payment.currency)}</strong>
            <button className="icon-button debt-delete-button" onClick={() => void handleDeletePayment(payment)} aria-label="Delete payment"><Trash2 size={14}/></button>
          </article>)}
          {!filteredPayments.length && <div className="debt-empty-state"><span><HandCoins size={21}/></span><strong>No payment records found</strong><p>{data?.payments.length ? 'Try a different search term.' : 'Payments recorded in this month and the previous five months will appear here.'}</p></div>}
        </div>}
      </>}
    </section>

    {debtModalOpen && <ModalShell title={editingDebt ? 'Edit debt account' : 'Add debt account'} description="Capture the original balance and the terms you are tracking." onClose={() => setDebtModalOpen(false)}>
      <form className="debt-form" onSubmit={handleDebtSubmit}>
        <div className="debt-form-grid"><label>Creditor<input required maxLength={120} value={debtForm.creditorName} onChange={event => setDebtForm(current => ({ ...current, creditorName: event.target.value }))} placeholder="Bank, lender, or person"/></label><label>Debt name<input required maxLength={120} value={debtForm.debtName} onChange={event => setDebtForm(current => ({ ...current, debtName: event.target.value }))} placeholder="Credit card, personal loan..."/></label></div>
        <div className="debt-form-grid"><label>Currency<select value={debtForm.currency} onChange={event => setDebtForm(current => ({ ...current, currency: event.target.value }))}>{['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY'].map(currency => <option key={currency}>{currency}</option>)}</select></label><label>Opening balance<input required type="number" min="0" step="0.01" value={debtForm.openingBalance} onChange={event => setDebtForm(current => ({ ...current, openingBalance: Number(event.target.value) }))}/></label></div>
        <div className="debt-form-grid"><label>Date opened<input required type="date" value={debtForm.openedOn} onChange={event => setDebtForm(current => ({ ...current, openedOn: event.target.value }))}/></label><label>Annual interest rate (%)<input type="number" min="0" max="100" step="0.01" value={debtForm.annualInterestRate} onChange={event => setDebtForm(current => ({ ...current, annualInterestRate: Number(event.target.value) }))}/></label></div>
        <div className="debt-form-grid"><label>Minimum monthly payment<input type="number" min="0" step="0.01" value={debtForm.minimumMonthlyPayment} onChange={event => setDebtForm(current => ({ ...current, minimumMonthlyPayment: Number(event.target.value) }))}/></label><label>Extra payment target<input type="number" min="0" step="0.01" value={debtForm.extraPaymentTarget} onChange={event => setDebtForm(current => ({ ...current, extraPaymentTarget: Number(event.target.value) }))}/></label></div>
        <div className="debt-form-grid"><label>Monthly due day <span className="debt-optional">Optional · 1–31</span><input type="number" min="1" max="31" step="1" value={debtForm.dueDay ?? ''} onChange={event => setDebtForm(current => ({ ...current, dueDay: event.target.value ? Number(event.target.value) : null }))} placeholder="e.g. 15"/></label>{editingDebt && <label>Account status<select value={debtForm.status} onChange={event => setDebtForm(current => ({ ...current, status: event.target.value as DebtStatus }))}>{STATUS_OPTIONS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>}</div>
        <label>Notes <span className="debt-optional">Optional</span><textarea rows={3} maxLength={1000} value={debtForm.notes} onChange={event => setDebtForm(current => ({ ...current, notes: event.target.value }))} placeholder="Terms, account details, or reminders"/></label>
        {debtFormError && <p className="debt-form-error">{debtFormError}</p>}
        <div className="debt-modal-actions"><button type="button" className="button button-secondary" onClick={() => setDebtModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={debtSaving}>{debtSaving ? 'Saving...' : editingDebt ? 'Save changes' : 'Create debt'}</button></div>
        {editingDebt && <p className="debt-form-note">Changing the opening balance changes the basis of the outstanding principal calculation. Currency is locked after the first payment, and opening balance cannot be reduced below principal already paid.</p>}
      </form>
    </ModalShell>}

    {planModalOpen && planDebt && planForm && <ModalShell title={plansByDebt.has(planDebt.id) ? 'Edit monthly plan' : 'Set monthly plan'} description={planDebt.creditor_name + ' · ' + planDebt.debt_name + ' · ' + paymentMonthLabel} onClose={() => setPlanModalOpen(false)} small>
      <form className="debt-form" onSubmit={handlePlanSubmit}>
        <div className="debt-form-grid"><label>Minimum due ({planDebt.currency})<input type="number" min="0" step="0.01" required value={planForm.minimumDue} onChange={event => setPlanForm(current => current ? { ...current, minimumDue: Number(event.target.value) } : current)}/></label><label>Extra target ({planDebt.currency})<input type="number" min="0" step="0.01" value={planForm.extraTarget} onChange={event => setPlanForm(current => current ? { ...current, extraTarget: Number(event.target.value) } : current)}/></label></div>
        <label>Due date<input type="date" value={planForm.dueDate ?? ''} onChange={event => setPlanForm(current => current ? { ...current, dueDate: event.target.value || null } : current)}/></label>
        <label>Notes <span className="debt-optional">Optional</span><textarea rows={3} value={planForm.notes} onChange={event => setPlanForm(current => current ? { ...current, notes: event.target.value } : current)} placeholder="Repayment notes for this month"/></label>
        {planError && <p className="debt-form-error">{planError}</p>}
        <div className="debt-modal-actions"><button type="button" className="button button-secondary" onClick={() => setPlanModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={planSaving}>{planSaving ? 'Saving...' : 'Save monthly plan'}</button></div>
      </form>
    </ModalShell>}

    {paymentModalOpen && paymentDebt && paymentForm && <ModalShell title="Record debt payment" description={paymentDebt.creditor_name + ' · ' + paymentDebt.debt_name + ' · Balance ' + money(paymentDebt.remaining_balance, paymentDebt.currency)} onClose={() => setPaymentModalOpen(false)} small>
      <form className="debt-form" onSubmit={handlePaymentSubmit}>
        <label>Payment date<input required type="date" value={paymentForm.paymentDate} onChange={event => setPaymentForm(current => current ? { ...current, paymentDate: event.target.value } : current)}/></label>
        <div className="debt-payment-split-title"><strong>Payment breakdown</strong><span>{paymentDebt.currency}</span></div>
        <div className="debt-form-grid"><label>Principal paid<input type="number" min="0" step="0.01" value={paymentForm.principalPaid || ''} onChange={event => setPaymentForm(current => current ? { ...current, principalPaid: Number(event.target.value) } : current)}/></label><label>Interest paid<input type="number" min="0" step="0.01" value={paymentForm.interestPaid || ''} onChange={event => setPaymentForm(current => current ? { ...current, interestPaid: Number(event.target.value) } : current)}/></label></div>
        <label>Fees paid<input type="number" min="0" step="0.01" value={paymentForm.feesPaid || ''} onChange={event => setPaymentForm(current => current ? { ...current, feesPaid: Number(event.target.value) } : current)}/></label>
        <div className="debt-payment-total-preview"><span>Total payment</span><strong>{money(paymentForm.principalPaid + paymentForm.interestPaid + paymentForm.feesPaid, paymentDebt.currency)}</strong></div>
        <label>Apply to monthly plan<select value={paymentForm.debtMonthlyPlanId ?? ''} onChange={event => setPaymentForm(current => current ? { ...current, debtMonthlyPlanId: event.target.value || null } : current)}><option value="">Do not link to a monthly plan</option>{(data?.plans ?? []).filter(plan => plan.debt_id === paymentDebt.id).map(plan => <option value={plan.id} key={plan.id}>{paymentMonthLabel} plan · minimum {money(plan.minimum_due, paymentDebt.currency)}</option>)}</select></label>
        <label>Reference number <span className="debt-optional">Optional</span><input maxLength={120} value={paymentForm.referenceNumber} onChange={event => setPaymentForm(current => current ? { ...current, referenceNumber: event.target.value } : current)} placeholder="Bank transaction or receipt reference"/></label>
        <label>Notes <span className="debt-optional">Optional</span><textarea rows={2} maxLength={1000} value={paymentForm.notes} onChange={event => setPaymentForm(current => current ? { ...current, notes: event.target.value } : current)} placeholder="Payment details"/></label>
        <p className="debt-form-note">The three components must add up to the total payment. Only principal reduces outstanding principal.</p>
        {paymentError && <p className="debt-form-error">{paymentError}</p>}
        <div className="debt-modal-actions"><button type="button" className="button button-secondary" onClick={() => setPaymentModalOpen(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={paymentSaving}>{paymentSaving ? 'Recording...' : 'Record payment'}</button></div>
      </form>
    </ModalShell>}
  </div>
}
