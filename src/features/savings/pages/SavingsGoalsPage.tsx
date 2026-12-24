import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  ArrowDownToLine, CalendarDays, CheckCircle2, Edit3, History, PiggyBank, Plus,
  RefreshCw, Search, Target, Trash2, TrendingUp, Wallet, X,
} from 'lucide-react'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createSavingsContribution, createSavingsGoal, deleteSavingsContribution, deleteSavingsGoal,
  getSavingsOverview, updateSavingsContribution, updateSavingsGoal,
} from '../services/savingsService'
import type {
  SavingsContribution, SavingsContributionInput, SavingsGoal, SavingsGoalInput,
  SavingsGoalStatus, SavingsOverview,
} from '../types/savings.types'
import './SavingsGoalsPage.css'

type SavingsTab = 'goals' | 'activity'
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'CAD', 'SGD', 'JPY']
const GOAL_STATUSES: { value: Exclude<SavingsGoalStatus, 'completed'>; label: string }[] = [
  { value: 'active', label: 'Active' }, { value: 'paused', label: 'Paused' }, { value: 'cancelled', label: 'Cancelled' },
]
const today = () => {
  const date = new Date()
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
const monthTitle = (month: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(month + '-01T00:00:00'))
const dateTitle = (value: string | null | undefined) => value
  ? new Intl.DateTimeFormat('en-PH', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value + 'T00:00:00'))
  : 'No target date'
const money = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return currency + ' ' + value.toLocaleString('en-PH', { maximumFractionDigits: 2 }) }
}
const emptyGoalForm = (): SavingsGoalInput => ({
  name: '', targetAmount: 0, currency: 'PHP', targetDate: null, status: 'active', notes: '',
})
const emptyContributionForm = (goalId = ''): SavingsContributionInput => ({
  goalId, contributionDate: today(), amount: 0, exchangeRateToPhp: 1, notes: '',
})

function displayedStatus(goal: SavingsGoal): SavingsGoalStatus {
  if (goal.current_saved >= goal.target_amount) return 'completed'
  return goal.status
}
function monthsRemaining(targetDate: string) {
  const target = new Date(targetDate + 'T00:00:00')
  const now = new Date()
  return Math.max(1, (target.getFullYear() - now.getFullYear()) * 12 + target.getMonth() - now.getMonth() + 1)
}
function monthlyPace(goal: SavingsGoal) {
  if (!goal.target_date || goal.remaining_amount <= 0) return null
  return goal.remaining_amount / monthsRemaining(goal.target_date)
}
function MetricCard({ title, helper, tone, icon, children }: {
  title: string; helper: string; tone: string; icon: ReactNode; children: ReactNode
}) {
  return <article className="sg-metric panel">
    <div className="sg-metric-top"><span className={'sg-metric-icon ' + tone}>{icon}</span><span className="sg-metric-tag">SAVINGS GOALS</span></div>
    <p>{title}</p>{children}<small>{helper}</small>
  </article>
}
function StatusPill({ status }: { status: SavingsGoalStatus }) {
  const label = status === 'completed' ? 'Completed' : status === 'cancelled' ? 'Cancelled' : status === 'paused' ? 'Paused' : 'Active'
  return <span className={'sg-status sg-status-' + status}>{label}</span>
}
function ModalShell({ title, description, onClose, children }: {
  title: string; description: string; onClose: () => void; children: ReactNode
}) {
  return <div className="sg-modal-overlay" role="presentation">
    <section className="sg-modal" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sg-modal-heading"><div><h2>{title}</h2><p>{description}</p></div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog"><X size={17}/></button>
      </div>
      {children}
    </section>
  </div>
}

export function SavingsGoalsPage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<SavingsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [activeTab, setActiveTab] = useState<SavingsTab>('goals')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [goalModalOpen, setGoalModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null)
  const [goalForm, setGoalForm] = useState<SavingsGoalInput>(emptyGoalForm)
  const [goalSaving, setGoalSaving] = useState(false)
  const [goalFormError, setGoalFormError] = useState('')

  const [contributionModalOpen, setContributionModalOpen] = useState(false)
  const [editingContribution, setEditingContribution] = useState<SavingsContribution | null>(null)
  const [contributionForm, setContributionForm] = useState<SavingsContributionInput>(emptyContributionForm)
  const [contributionSaving, setContributionSaving] = useState(false)
  const [contributionFormError, setContributionFormError] = useState('')

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try { setData(await getSavingsOverview(selectedMonth)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load savings goals.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [selectedMonth])
  useEffect(() => { void load() }, [load, refreshKey])

  const filteredGoals = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.goals ?? []).filter(goal => {
      const status = displayedStatus(goal)
      const matchesStatus = statusFilter === 'all' || status === statusFilter
      const text = [goal.name, goal.currency, goal.notes].filter(Boolean).join(' ').toLowerCase()
      return matchesStatus && (!term || text.includes(term))
    })
  }, [data, search, statusFilter])

  const filteredContributions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (data?.contributions ?? []).filter(item => {
      const text = [item.goal_name, item.currency, item.notes, item.contribution_date].filter(Boolean).join(' ').toLowerCase()
      return !term || text.includes(term)
    })
  }, [data, search])

  const openNewGoal = () => {
    setEditingGoal(null); setGoalForm(emptyGoalForm()); setGoalFormError(''); setMutationError(''); setGoalModalOpen(true)
  }
  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal)
    setGoalForm({
      name: goal.name, targetAmount: goal.target_amount, currency: goal.currency,
      targetDate: goal.target_date, status: goal.status === 'completed' ? 'active' : goal.status, notes: goal.notes ?? '',
    })
    setGoalFormError(''); setMutationError(''); setGoalModalOpen(true)
  }

  const handleDeleteGoal = async (goal: SavingsGoal) => {
    if (goal.contribution_count > 0) {
      setMutationError('This goal has contribution history. Delete its contributions individually first, or mark the goal as Cancelled to preserve its history.')
      return
    }
    if (!window.confirm('Delete "' + goal.name + '"? This goal has no contributions and this action cannot be undone.')) return
    setMutationError('')
    try {
      await deleteSavingsGoal(goal.id)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to delete savings goal.')
    }
  }
  const openNewContribution = (goal?: SavingsGoal) => {
    const eligibleGoals = (data?.goals ?? []).filter(item => item.status === 'active' && item.current_saved < item.target_amount)
    const selected = goal && eligibleGoals.some(item => item.id === goal.id) ? goal.id : eligibleGoals[0]?.id ?? ''
    setEditingContribution(null); setContributionForm(emptyContributionForm(selected))
    setContributionFormError(''); setMutationError(''); setContributionModalOpen(true)
  }
  const openEditContribution = (item: SavingsContribution) => {
    setEditingContribution(item)
    setContributionForm({
      goalId: item.savings_goal_id, contributionDate: item.contribution_date, amount: item.amount,
      exchangeRateToPhp: item.exchange_rate_to_php, notes: item.notes ?? '',
    })
    setContributionFormError(''); setMutationError(''); setContributionModalOpen(true)
  }

  const handleGoalSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setGoalSaving(true); setGoalFormError('')
    try {
      if (editingGoal) await updateSavingsGoal(editingGoal.id, goalForm)
      else await createSavingsGoal(goalForm)
      setGoalModalOpen(false); setRefreshKey(value => value + 1)
    } catch (cause) { setGoalFormError(cause instanceof Error ? cause.message : 'Unable to save savings goal.') }
    finally { setGoalSaving(false) }
  }
  const handleContributionSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setContributionSaving(true); setContributionFormError('')
    try {
      if (editingContribution) await updateSavingsContribution(editingContribution.id, contributionForm)
      else await createSavingsContribution(contributionForm)
      setContributionModalOpen(false); setActiveTab('activity'); setRefreshKey(value => value + 1)
    } catch (cause) { setContributionFormError(cause instanceof Error ? cause.message : 'Unable to save contribution.') }
    finally { setContributionSaving(false) }
  }
  const handleDeleteContribution = async (item: SavingsContribution) => {
    if (!window.confirm('Delete the contribution of ' + money(item.amount, item.currency) + ' for ' + item.goal_name + '? The goal balance will be recalculated.')) return
    setMutationError('')
    try { await deleteSavingsContribution(item.id); setRefreshKey(value => value + 1) }
    catch (cause) { setMutationError(cause instanceof Error ? cause.message : 'Unable to delete contribution.') }
  }

  const eligibleGoals = (data?.goals ?? []).filter(goal => goal.status === 'active' && goal.current_saved < goal.target_amount)
  const selectedContributionGoal = (data?.goals ?? []).find(goal => goal.id === contributionForm.goalId)
  const monthLabel = monthTitle(selectedMonth)
  const effectiveContributionRate = selectedContributionGoal?.currency === 'PHP' ? 1 : contributionForm.exchangeRateToPhp
  const phpPreview = contributionForm.amount * effectiveContributionRate

  return <div className="page-content sg-page">
    <div className="page-heading sg-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Savings Goals</h1><p className="page-description">Turn savings targets into a plan, then keep every contribution accounted for.</p></div>
      <div className="sg-heading-actions">
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-primary" onClick={openNewGoal}><Plus size={16}/> New goal</button>
      </div>
    </div>
    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss error"><X size={14}/></button></div>}
    {!!data?.currencyMismatchCount && <div className="sg-warning"><span><Target size={15}/></span><p>{data.currencyMismatchCount} contribution(s) use a different currency than their goal. They are excluded from goal progress; correct those records in Contribution history.</p></div>}

    <section className="sg-metric-grid">
      <MetricCard title="Total saved" helper="PHP equivalent · historical FX rates" tone="sg-blue" icon={<Wallet size={18}/>}>
        <strong className="sg-metric-value">{loading ? '—' : money(data?.totalSavedPhp ?? 0, 'PHP')}</strong>
      </MetricCard>
      <MetricCard title="Added this month" helper={monthLabel + ' · converted to PHP'} tone="sg-green" icon={<TrendingUp size={18}/>}>
        <strong className="sg-metric-value">{loading ? '—' : money(data?.contributedThisMonthPhp ?? 0, 'PHP')}</strong>
      </MetricCard>
      <MetricCard title="Active goals" helper="Goals still building toward their target" tone="sg-orange" icon={<Target size={18}/>}>
        <strong className="sg-metric-value">{loading ? '—' : String(data?.activeGoalCount ?? 0)}</strong>
      </MetricCard>
      <MetricCard title="Completed goals" helper="Goal balance has reached its target" tone="sg-violet" icon={<CheckCircle2 size={18}/>}>
        <strong className="sg-metric-value">{loading ? '—' : String(data?.completedGoalCount ?? 0)}</strong>
      </MetricCard>
    </section>

    <section className="sg-workspace panel">
      <div className="sg-workspace-heading">
        <div><p className="eyebrow">YOUR SAVINGS WORKSPACE</p><h2>Goals and contributions</h2><p>Balances are calculated from your contribution history, not manually entered totals.</p></div>
        <div className="sg-month-context"><CalendarDays size={14}/>{monthLabel}</div>
      </div>
      <div className="sg-tabs" role="tablist" aria-label="Savings sections">
        <button role="tab" aria-selected={activeTab === 'goals'} className={activeTab === 'goals' ? 'active' : ''} onClick={() => setActiveTab('goals')}><PiggyBank size={14}/> Goals <span>{data?.goals.length ?? 0}</span></button>
        <button role="tab" aria-selected={activeTab === 'activity'} className={activeTab === 'activity' ? 'active' : ''} onClick={() => setActiveTab('activity')}><History size={14}/> Contribution history <span>{data?.contributions.length ?? 0}</span></button>
      </div>
      <div className="sg-toolbar">
        <label className="sg-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={activeTab === 'goals' ? 'Search goals...' : 'Search goal, date or notes...'}/></label>
        {activeTab === 'goals' && <label className="sg-filter"><span>Status</span><select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="paused">Paused</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></label>}
        {activeTab === 'activity' && <span className="sg-toolbar-note">All recorded contributions</span>}
        {activeTab === 'activity' && <button className="button button-primary button-compact" onClick={() => openNewContribution()} disabled={!eligibleGoals.length}><Plus size={14}/> Add contribution</button>}
      </div>

      {loading ? <div className="sg-state"><RefreshCw size={18} className="spin"/> Loading savings data...</div> : <>
        {activeTab === 'goals' && <div className="sg-goal-grid">
          {filteredGoals.map(goal => {
            const status = displayedStatus(goal)
            const pace = monthlyPace(goal)
            const canContribute = status === 'active' && goal.status === 'active'
            return <article className="sg-goal-card" key={goal.id}>
              <div className="sg-goal-top">
                <span className="sg-goal-icon"><Target size={18}/></span>
                <div className="sg-goal-actions">
                  <StatusPill status={status}/>
                  <button type="button" className="icon-button" onClick={() => openEditGoal(goal)} aria-label={'Edit ' + goal.name} title="Edit goal"><Edit3 size={14}/></button>
                  <button type="button" className="icon-button sg-delete-button sg-goal-delete-button" onClick={() => void handleDeleteGoal(goal)} aria-label={'Delete ' + goal.name} title={goal.contribution_count > 0 ? 'Delete its contributions first to preserve financial history' : 'Delete goal'} disabled={goal.contribution_count > 0}><Trash2 size={14}/></button>
                </div>
              </div>
              <h3>{goal.name}</h3>
              {goal.notes && <p className="sg-goal-notes">{goal.notes}</p>}
              <div className="sg-goal-balance"><div><small>Saved so far</small><strong>{money(goal.current_saved, goal.currency)}</strong></div><div><small>Target amount</small><strong>{money(goal.target_amount, goal.currency)}</strong></div></div>
              <div className="sg-progress-track"><span style={{ width: goal.progress_percent + '%' }}/></div>
              <div className="sg-progress-meta"><strong>{goal.progress_percent.toFixed(1)}% complete</strong><span>{money(goal.remaining_amount, goal.currency)} remaining</span></div>
              <div className="sg-goal-details">
                <div><small>Target date</small><strong>{dateTitle(goal.target_date)}</strong></div>
                <div><small>Monthly pace needed</small><strong>{pace === null ? '—' : money(pace, goal.currency)}</strong></div>
              </div>
              <div className="sg-goal-footer">
                <span>{goal.contribution_count} contribution{goal.contribution_count === 1 ? '' : 's'}</span>
                <div>{canContribute && <button className="sg-text-action" onClick={() => openNewContribution(goal)}><Plus size={13}/> Add money</button>}</div>
              </div>
            </article>
          })}
          {!filteredGoals.length && <div className="sg-empty-state"><span><PiggyBank size={21}/></span><strong>{data?.goals.length ? 'No matching goals' : 'Start with one clear target'}</strong><p>{data?.goals.length ? 'Try another search or status filter.' : 'Create a goal for an emergency fund, a major purchase, travel or another priority.'}</p>{!data?.goals.length && <button className="button button-primary" onClick={openNewGoal}><Plus size={15}/> Create your first goal</button>}</div>}
        </div>}

        {activeTab === 'activity' && <div className="sg-activity-list">
          {!filteredContributions.length ? <div className="sg-empty-state"><span><ArrowDownToLine size={21}/></span><strong>{data?.contributions.length ? 'No matching contributions' : 'No contributions recorded'}</strong><p>{data?.contributions.length ? 'Try a different search.' : 'Record each amount you move into a savings goal to keep the balance and history accurate.'}</p>{!data?.contributions.length && <button className="button button-primary" onClick={() => openNewContribution()} disabled={!eligibleGoals.length}><Plus size={15}/> Record a contribution</button>}</div> : <>
            <div className="sg-activity-header"><span>Date</span><span>Goal</span><span>Contribution</span><span>PHP equivalent</span><span>Notes</span><span>Actions</span></div>
            {filteredContributions.map(item => <div className="sg-activity-row" key={item.id}>
              <div className="sg-activity-date">{dateTitle(item.contribution_date)}</div>
              <div className="sg-activity-goal"><span><PiggyBank size={15}/></span><strong>{item.goal_name}</strong></div>
              <strong className="sg-activity-amount">{money(item.amount, item.currency)}</strong>
              <span className="sg-activity-php">{money(item.amount_php, 'PHP')}<small>1 {item.currency} = {item.exchange_rate_to_php.toLocaleString('en-PH')} PHP</small></span>
              <span className="sg-activity-notes">{item.notes || '—'}</span>
              <div className="sg-activity-actions"><button className="icon-button" onClick={() => openEditContribution(item)} aria-label="Edit contribution"><Edit3 size={14}/></button><button type="button" className="icon-button sg-delete-button sg-contribution-delete-button" onClick={() => void handleDeleteContribution(item)} aria-label={'Delete contribution for ' + item.goal_name} title="Delete contribution"><Trash2 size={14}/></button></div>
            </div>)}
          </>}
        </div>}
      </>}
    </section>

    {goalModalOpen && <ModalShell title={editingGoal ? 'Edit savings goal' : 'Create savings goal'} description="Set a target you can measure and work toward." onClose={() => setGoalModalOpen(false)}>
      <form className="sg-form" onSubmit={handleGoalSubmit}>
        <label>Goal name<input value={goalForm.name} onChange={event => setGoalForm(value => ({ ...value, name: event.target.value }))} placeholder="Emergency fund, new laptop, travel..." required maxLength={100}/></label>
        <div className="sg-form-grid">
          <label>Target amount<input type="number" min="0.01" step="0.01" value={goalForm.targetAmount || ''} onChange={event => setGoalForm(value => ({ ...value, targetAmount: Number(event.target.value) }))} required/></label>
          <label>Currency<select disabled={!!editingGoal?.contribution_count} value={goalForm.currency} onChange={event => setGoalForm(value => ({ ...value, currency: event.target.value }))}>{CURRENCIES.map(currency => <option value={currency} key={currency}>{currency}</option>)}</select></label>
          <label><span className="sg-label-heading">Target date <span className="sg-optional">Optional</span></span><input type="date" value={goalForm.targetDate ?? ''} onChange={event => setGoalForm(value => ({ ...value, targetDate: event.target.value || null }))}/></label>
          <label>Status<select value={goalForm.status} onChange={event => setGoalForm(value => ({ ...value, status: event.target.value as SavingsGoalInput['status'] }))}>{GOAL_STATUSES.map(status => <option value={status.value} key={status.value}>{status.label}</option>)}</select></label>
        </div>
        <label><span className="sg-label-heading">Notes <span className="sg-optional">Optional</span></span><textarea rows={3} value={goalForm.notes} onChange={event => setGoalForm(value => ({ ...value, notes: event.target.value }))} placeholder="What is this goal for?"/></label>
        {editingGoal?.contribution_count ? <p className="sg-form-note">This goal already has contributions. Its currency is locked so historical deposits remain comparable.</p> : null}
        {goalFormError && <p className="sg-form-error">{goalFormError}</p>}
        <div className="sg-modal-actions"><button type="button" className="button button-secondary" onClick={() => setGoalModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={goalSaving}>{goalSaving ? 'Saving...' : editingGoal ? 'Save changes' : 'Create goal'}</button></div>
      </form>
    </ModalShell>}

    {contributionModalOpen && <ModalShell title={editingContribution ? 'Edit contribution' : 'Record contribution'} description="Add money moved into this savings goal. The PHP equivalent uses the rate recorded today." onClose={() => setContributionModalOpen(false)}>
      <form className="sg-form" onSubmit={handleContributionSubmit}>
        <label>Savings goal<select value={contributionForm.goalId} onChange={event => setContributionForm(value => ({ ...value, goalId: event.target.value }))} disabled={!!editingContribution} required>
          <option value="">Select a goal</option>{(data?.goals ?? []).filter(goal => editingContribution ? goal.id === editingContribution.savings_goal_id : goal.status === 'active' && goal.current_saved < goal.target_amount).map(goal => <option key={goal.id} value={goal.id}>{goal.name} · {goal.currency}</option>)}
        </select></label>
        <div className="sg-form-grid">
          <label>Contribution date<input type="date" value={contributionForm.contributionDate} onChange={event => setContributionForm(value => ({ ...value, contributionDate: event.target.value }))} required/></label>
          <label>Amount ({selectedContributionGoal?.currency ?? '—'})<input type="number" min="0.01" step="0.01" value={contributionForm.amount || ''} onChange={event => setContributionForm(value => ({ ...value, amount: Number(event.target.value) }))} required/></label>
          {selectedContributionGoal && selectedContributionGoal.currency !== 'PHP' && <label>Exchange rate to PHP<input type="number" min="0.00000001" step="0.00000001" value={contributionForm.exchangeRateToPhp} onChange={event => setContributionForm(value => ({ ...value, exchangeRateToPhp: Number(event.target.value) }))} required/></label>}
        </div>
        {selectedContributionGoal && <div className="sg-contribution-preview"><span>PHP equivalent at recorded rate</span><strong>{money(phpPreview, 'PHP')}</strong><small>1 {selectedContributionGoal.currency} = {effectiveContributionRate.toLocaleString('en-PH')} PHP</small></div>}
        <label><span className="sg-label-heading">Notes <span className="sg-optional">Optional</span></span><textarea rows={3} value={contributionForm.notes} onChange={event => setContributionForm(value => ({ ...value, notes: event.target.value }))} placeholder="Where did this contribution come from?"/></label>
        <p className="sg-form-note">The contribution currency must match the goal currency. Historical exchange rates are kept with each contribution.</p>
        {contributionFormError && <p className="sg-form-error">{contributionFormError}</p>}
        <div className="sg-modal-actions"><button type="button" className="button button-secondary" onClick={() => setContributionModalOpen(false)}>Cancel</button><button className="button button-primary" disabled={contributionSaving || !selectedContributionGoal}>{contributionSaving ? 'Saving...' : editingContribution ? 'Save changes' : 'Record contribution'}</button></div>
      </form>
    </ModalShell>}
  </div>
}
