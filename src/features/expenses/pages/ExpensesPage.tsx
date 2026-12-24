import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  ArrowUpRight, Banknote, CalendarDays, Check, ChevronDown,
  CircleAlert, ClipboardList, Edit3, Filter, Gauge, Layers3, Plus, RefreshCw,
  Search, ShoppingBag, Tag, Trash2, X,
} from 'lucide-react'
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import type { LayoutContext } from '../../../components/layout/AppLayout'
import {
  createExpenseCategory, createExpenseTransaction, deleteExpenseTransaction,
  getExpenseOverview, saveMonthlyBudget, setExpenseCategoryActive,
  updateExpenseCategory, updateExpenseTransaction,
} from '../services/expenseService'
import type {
  ExpenseCategory, ExpenseCategoryGroup, ExpenseOverview, ExpenseTransaction,
  ExpenseTransactionInput, ExpenseCategoryInput, MonthlyBudgetInput, MonthlyBudget,
} from '../types/expense.types'

const GROUPS: { value: ExpenseCategoryGroup; label: string }[] = [
  { value: 'needs', label: 'Needs' },
  { value: 'wants', label: 'Wants' },
  { value: 'savings', label: 'Savings' },
  { value: 'giving', label: 'Giving' },
  { value: 'debt', label: 'Debt' },
  { value: 'other', label: 'Other' },
]
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY']
const PALETTE = ['#3478E5', '#16A37A', '#E5A34D', '#8B76D2', '#DB7C87', '#269CB4', '#70849B']
const today = () => {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
const peso = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
const currencyAmount = (value: number, currency: string) => {
  try { return new Intl.NumberFormat('en-PH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value) }
  catch { return `${currency} ${value.toLocaleString('en-PH', { maximumFractionDigits: 2 })}` }
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('en-PH', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${value}T00:00:00`))
const monthLabel = (value: string) => new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(`${value}-01T00:00:00`))
const groupLabel = (value: string) => GROUPS.find(group => group.value === value)?.label ?? 'Other'

interface ExpenseForm {
  categoryId: string
  amount: string
  currency: string
  exchangeRateToPhp: string
  transactionDate: string
  merchant: string
  description: string
}
interface CategoryForm {
  name: string
  categoryGroup: ExpenseCategoryGroup
  color: string
  icon: string
}
interface BudgetForm {
  categoryId: string
  plannedAmount: string
  notes: string
}
const emptyExpenseForm = (month: string): ExpenseForm => ({
  categoryId: '', amount: '', currency: 'PHP', exchangeRateToPhp: '1',
  transactionDate: month === today().slice(0, 7) ? today() : `${month}-01`,
  merchant: '', description: '',
})
const emptyCategoryForm = (): CategoryForm => ({ name: '', categoryGroup: 'needs', color: '#3478E5', icon: '' })
const emptyBudgetForm = (): BudgetForm => ({ categoryId: '', plannedAmount: '', notes: '' })

function MetricCard({ title, value, caption, tone, icon }: {
  title: string; value: string; caption: string; tone: string; icon: ReactNode
}) {
  return <article className="expense-metric panel">
    <div className="expense-metric-top"><span className={`expense-metric-icon ${tone}`}>{icon}</span><span className="expense-metric-label">SELECTED MONTH</span></div>
    <p>{title}</p><strong>{value}</strong><small>{caption}</small>
  </article>
}

export function ExpensesPage() {
  const { selectedMonth } = useOutletContext<LayoutContext>()
  const [data, setData] = useState<ExpenseOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [mutationError, setMutationError] = useState('')
  const [tab, setTab] = useState<'transactions' | 'budgets' | 'categories'>('transactions')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [groupFilter, setGroupFilter] = useState('all')
  const [showInactive, setShowInactive] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  const [expenseModal, setExpenseModal] = useState(false)
  const [editingExpense, setEditingExpense] = useState<ExpenseTransaction | null>(null)
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(emptyExpenseForm(selectedMonth))
  const [expenseSaving, setExpenseSaving] = useState(false)
  const [expenseError, setExpenseError] = useState('')

  const [categoryModal, setCategoryModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState<ExpenseCategory | null>(null)
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(emptyCategoryForm())
  const [categorySaving, setCategorySaving] = useState(false)
  const [categoryError, setCategoryError] = useState('')

  const [budgetModal, setBudgetModal] = useState(false)
  const [editingBudget, setEditingBudget] = useState<MonthlyBudget | null>(null)
  const [budgetForm, setBudgetForm] = useState<BudgetForm>(emptyBudgetForm())
  const [budgetSaving, setBudgetSaving] = useState(false)
  const [budgetError, setBudgetError] = useState('')

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true)
    else setLoading(true)
    setError('')
    try { setData(await getExpenseOverview(selectedMonth)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Unable to load expense data.') }
    finally { setLoading(false); setRefreshing(false) }
  }, [selectedMonth])

  useEffect(() => { void load() }, [load, refreshKey])

  const monthTransactions = useMemo(() => (data?.transactions ?? []).filter(row =>
    row.transaction_date.slice(0, 7) === selectedMonth,
  ), [data, selectedMonth])

  const filteredTransactions = useMemo(() => {
    const term = search.trim().toLowerCase()
    return monthTransactions.filter(row => {
      const matchesCategory = categoryFilter === 'all' || row.category_id === categoryFilter
      const matchesGroup = groupFilter === 'all' || row.category?.category_group === groupFilter
      const haystack = [row.merchant, row.description, row.category?.name, row.currency].filter(Boolean).join(' ').toLowerCase()
      return matchesCategory && matchesGroup && (!term || haystack.includes(term))
    })
  }, [monthTransactions, search, categoryFilter, groupFilter])

  const visibleCategories = useMemo(() => (data?.categories ?? [])
    .filter(category => showInactive || category.is_active)
    .filter(category => {
      const term = search.trim().toLowerCase()
      return (!term || category.name.toLowerCase().includes(term)) &&
        (groupFilter === 'all' || category.category_group === groupFilter)
    }), [data, search, showInactive, groupFilter])

  const budgetUsage = data && data.budgetTotalPhp > 0 ? data.budgetSpentPhp / data.budgetTotalPhp * 100 : 0

  const openNewExpense = () => {
    setEditingExpense(null)
    setExpenseForm(emptyExpenseForm(selectedMonth))
    setExpenseError('')
    setMutationError('')
    setExpenseModal(true)
  }
  const openEditExpense = (row: ExpenseTransaction) => {
    setEditingExpense(row)
    setExpenseForm({
      categoryId: row.category_id ?? '',
      amount: String(row.amount),
      currency: row.currency,
      exchangeRateToPhp: String(row.exchange_rate_to_php),
      transactionDate: row.transaction_date,
      merchant: row.merchant ?? '',
      description: row.description ?? '',
    })
    setExpenseError('')
    setMutationError('')
    setExpenseModal(true)
  }
  const openNewCategory = () => {
    setEditingCategory(null)
    setCategoryForm(emptyCategoryForm())
    setCategoryError('')
    setMutationError('')
    setCategoryModal(true)
  }
  const openEditCategory = (row: ExpenseCategory) => {
    setEditingCategory(row)
    setCategoryForm({ name: row.name, categoryGroup: row.category_group, color: row.color ?? '#3478E5', icon: row.icon ?? '' })
    setCategoryError('')
    setMutationError('')
    setCategoryModal(true)
  }
  const openBudget = (row?: MonthlyBudget, categoryId?: string) => {
    setEditingBudget(row ?? null)
    setBudgetForm(row
      ? { categoryId: row.category_id, plannedAmount: String(row.planned_amount), notes: row.notes ?? '' }
      : { categoryId: categoryId ?? '', plannedAmount: '', notes: '' })
    setBudgetError('')
    setMutationError('')
    setBudgetModal(true)
  }

  const submitExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setExpenseError('')
    setExpenseSaving(true)
    const input: ExpenseTransactionInput = {
      categoryId: expenseForm.categoryId || null,
      amount: Number(expenseForm.amount),
      currency: expenseForm.currency,
      exchangeRateToPhp: Number(expenseForm.exchangeRateToPhp),
      transactionDate: expenseForm.transactionDate,
      merchant: expenseForm.merchant,
      description: expenseForm.description,
    }
    try {
      if (editingExpense) await updateExpenseTransaction(editingExpense.id, input)
      else await createExpenseTransaction(input)
      setExpenseModal(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setExpenseError(cause instanceof Error ? cause.message : 'Unable to save expense.')
    } finally { setExpenseSaving(false) }
  }

  const submitCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCategoryError('')
    setCategorySaving(true)
    const input: ExpenseCategoryInput = categoryForm
    try {
      if (editingCategory) await updateExpenseCategory(editingCategory.id, input)
      else await createExpenseCategory(input)
      setCategoryModal(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setCategoryError(cause instanceof Error ? cause.message : 'Unable to save category.')
    } finally { setCategorySaving(false) }
  }

  const submitBudget = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setBudgetError('')
    setBudgetSaving(true)
    const input: MonthlyBudgetInput = {
      categoryId: budgetForm.categoryId,
      monthStart: `${selectedMonth}-01`,
      plannedAmount: Number(budgetForm.plannedAmount),
      currency: 'PHP',
      notes: budgetForm.notes,
    }
    try {
      await saveMonthlyBudget(input)
      setBudgetModal(false)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setBudgetError(cause instanceof Error ? cause.message : 'Unable to save budget.')
    } finally { setBudgetSaving(false) }
  }

  const removeExpense = async (row: ExpenseTransaction) => {
    const label = row.merchant || row.description || row.category?.name || 'this expense'
    if (!window.confirm(`Delete ${label} dated ${dateLabel(row.transaction_date)}? This cannot be undone.`)) return
    setMutationError('')
    try {
      await deleteExpenseTransaction(row.id)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to delete expense.')
    }
  }

  const toggleCategory = async (row: ExpenseCategory) => {
    setMutationError('')
    try {
      await setExpenseCategoryActive(row.id, !row.is_active)
      setRefreshKey(value => value + 1)
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : 'Unable to update category.')
    }
  }

  const setCurrency = (currency: string) => setExpenseForm(current => ({
    ...current,
    currency,
    exchangeRateToPhp: currency === 'PHP' ? '1' : '',
  }))

  return <div className="page-content expenses-page">
    <div className="page-heading expenses-heading">
      <div><p className="eyebrow">MONEY MANAGEMENT</p><h1>Expenses & Budget</h1><p className="page-description">See where your money goes, set monthly limits, and stay ahead of overspending.</p></div>
      <div className="expenses-heading-actions">
        <button className="button button-secondary" onClick={() => void load(true)} disabled={loading || refreshing}><RefreshCw size={14} className={refreshing ? 'spin' : ''}/>{refreshing ? 'Refreshing' : 'Refresh'}</button>
        <button className="button button-secondary" onClick={openNewCategory}><Tag size={14}/> Category</button>
        <button className="button button-primary" onClick={openNewExpense}><Plus size={15}/> Add expense</button>
      </div>
    </div>

    {error && <div className="alert alert-error"><span>{error}</span><button onClick={() => void load(true)}>Try again</button></div>}
    {mutationError && <div className="alert alert-error"><span>{mutationError}</span><button onClick={() => setMutationError('')} aria-label="Dismiss"><X size={14}/></button></div>}

    <section className="expense-metric-grid">
      <MetricCard title="Total expenses" value={loading ? '—' : peso(data?.monthExpensesPhp ?? 0)} caption={monthLabel(selectedMonth)} tone="expense-blue" icon={<ArrowUpRight size={18}/>}/>
      <MetricCard title="Budget remaining" value={loading ? '—' : peso(data?.budgetRemainingPhp ?? 0)} caption={data?.budgetTotalPhp ? 'Planned budget less spending' : 'Create monthly category budgets'} tone={(data?.budgetRemainingPhp ?? 0) >= 0 ? 'expense-green' : 'expense-red'} icon={<Gauge size={18}/>}/>
      <MetricCard title="Budget utilization" value={loading ? '—' : data?.budgetTotalPhp ? `${budgetUsage.toFixed(1)}%` : '—'} caption={data?.budgetTotalPhp ? `${peso(data.budgetSpentPhp)} allocated spend` : 'No budget allocated'} tone="expense-violet" icon={<ClipboardList size={18}/>}/>
      <MetricCard title="Transactions" value={loading ? '—' : String(data?.transactionCount ?? 0)} caption={data?.transactionCount ? `Average ${peso(data.averageExpensePhp)} per entry` : 'No expenses recorded yet'} tone="expense-orange" icon={<Banknote size={18}/>}/>
    </section>

    <section className="expenses-analytics-grid">
      <article className="panel expense-trend-panel">
        <div className="expense-panel-heading"><div><h2>Spending trend</h2><p>Actual expenses over the last six months</p></div><span className="expense-period-chip"><CalendarDays size={12}/>{monthLabel(selectedMonth)}</span></div>
        <div className="expense-chart-total"><span>Selected month</span><strong>{loading ? '—' : peso(data?.monthExpensesPhp ?? 0)}</strong></div>
        <div className="expense-chart-wrap">
          {loading ? <div className="expense-loading"><span className="loading-spinner"/>Loading expense trend...</div> : <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data?.trend ?? []} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs><linearGradient id="expenseAreaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e29a43" stopOpacity={.23}/><stop offset="95%" stopColor="#e29a43" stopOpacity={.015}/></linearGradient></defs>
              <CartesianGrid stroke="#edf1f6" strokeDasharray="3 5" vertical={false}/>
              <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: '#8e9aac', fontSize: 10 }} dy={9}/>
              <YAxis tickLine={false} axisLine={false} tick={{ fill: '#9aa5b4', fontSize: 9 }} tickFormatter={value => value >= 1000 ? `₱${Math.round(value / 1000)}k` : `₱${value}`} width={51}/>
              <Tooltip contentStyle={{ border: '1px solid #e8edf4', borderRadius: 11, boxShadow: '0 8px 25px #1c2f4a12', fontSize: 11 }} formatter={value => [peso(Number(value)), 'Expenses']} labelStyle={{ color: '#34445a', fontWeight: 700, marginBottom: 4 }}/>
              <Area type="monotone" dataKey="total" stroke="#dc9140" strokeWidth={2.6} fill="url(#expenseAreaFill)" activeDot={{ r: 5, strokeWidth: 0 }} dot={false}/>
            </AreaChart>
          </ResponsiveContainer>}
        </div>
        <div className="expense-chart-footnote"><span>Interactive chart · Hover to inspect monthly spending</span><span>PHP equivalent</span></div>
      </article>

      <article className="panel expense-category-panel">
        <div className="expense-panel-heading"><div><h2>Spending by category</h2><p>Breakdown for {monthLabel(selectedMonth)}</p></div><span className="expense-category-count">{data?.categorySpend.length ?? 0} categories</span></div>
        {loading ? <div className="expense-loading">Loading categories...</div> : data?.categorySpend.length ? <div className="expense-category-list">
          {data.categorySpend.slice(0, 6).map(row => {
            const percent = data.monthExpensesPhp > 0 ? row.totalPhp / data.monthExpensesPhp * 100 : 0
            return <div className="expense-category-row" key={row.categoryId ?? 'uncategorized'}>
              <div className="expense-category-row-top"><span><i style={{ background: row.color }}/>{row.name}</span><strong>{peso(row.totalPhp)}</strong></div>
              <div className="expense-category-track"><span style={{ width: `${percent}%`, background: row.color }}/></div>
              <div className="expense-category-bottom"><span>{groupLabel(row.group)}</span><span>{percent.toFixed(1)}%</span></div>
            </div>
          })}
        </div> : <div className="expense-no-category"><span><Layers3 size={20}/></span><strong>No spending to break down</strong><p>Once expenses are categorized, your spending mix will appear here.</p></div>}
      </article>
    </section>

    <section className="panel expense-records-panel">
      <div className="expense-records-heading">
        <div><h2>Expense management</h2><p>Manage transactions, monthly budgets and spending categories.</p></div>
        <div className="expense-records-tools">
          <div className="expense-tabs" role="tablist" aria-label="Expense views">
            <button role="tab" aria-selected={tab === 'transactions'} className={tab === 'transactions' ? 'active' : ''} onClick={() => { setTab('transactions'); setSearch('') }}><Banknote size={14}/> Transactions</button>
            <button role="tab" aria-selected={tab === 'budgets'} className={tab === 'budgets' ? 'active' : ''} onClick={() => { setTab('budgets'); setSearch('') }}><Gauge size={14}/> Budgets <span>{data?.budgets.length ?? 0}</span></button>
            <button role="tab" aria-selected={tab === 'categories'} className={tab === 'categories' ? 'active' : ''} onClick={() => { setTab('categories'); setSearch('') }}><Tag size={14}/> Categories</button>
          </div>
          {tab === 'budgets' && <button className="button button-primary expense-add-budget" onClick={() => openBudget()}><Plus size={14}/> Set budget</button>}
        </div>
      </div>

      <div className="expense-toolbar">
        <label className="expense-search"><Search size={15}/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={tab === 'transactions' ? 'Search merchant, description or category...' : tab === 'budgets' ? 'Search budget categories...' : 'Search categories...'}/>{search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={13}/></button>}</label>
        {tab === 'transactions' ? <>
          <label className="expense-filter"><Filter size={14}/><select value={categoryFilter} onChange={event => setCategoryFilter(event.target.value)}><option value="all">All categories</option>{(data?.categories ?? []).map(category => <option key={category.id} value={category.id}>{category.name}</option>)}</select><ChevronDown size={13}/></label>
          <label className="expense-filter"><select value={groupFilter} onChange={event => setGroupFilter(event.target.value)}><option value="all">All groups</option>{GROUPS.map(group => <option key={group.value} value={group.value}>{group.label}</option>)}</select><ChevronDown size={13}/></label>
        </> : tab === 'categories' ? <label className="expense-toggle-filter"><input type="checkbox" checked={showInactive} onChange={event => setShowInactive(event.target.checked)}/> Show inactive</label> : <span className="expense-month-note"><CalendarDays size={13}/>{monthLabel(selectedMonth)}</span>}
      </div>

      {tab === 'transactions' && <div className="expense-table-wrap"><table className="expense-table">
        <thead><tr><th>Date</th><th>Merchant / description</th><th>Category</th><th>Amount</th><th>PHP equivalent</th><th aria-label="Actions"/></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan={6}><div className="expense-table-empty">Loading expenses...</div></td></tr> : filteredTransactions.length ? filteredTransactions.map(row => <tr key={row.id}>
            <td><span className="expense-date-cell"><CalendarDays size={13}/>{dateLabel(row.transaction_date)}</span></td>
            <td><span className="expense-description-cell"><strong>{row.merchant || row.description || 'Expense'}</strong><small>{row.description && row.merchant ? row.description : row.currency}</small></span></td>
            <td>{row.category ? <span className="expense-category-pill"><i style={{ background: row.category.color ?? '#94A3B8' }}/>{row.category.name}</span> : <span className="expense-uncategorized">Uncategorized</span>}</td>
            <td><strong className="expense-amount">{currencyAmount(row.amount, row.currency)}</strong></td>
            <td><strong className="expense-php-amount">{peso(Number(row.amount_php ?? 0))}</strong></td>
            <td><div className="expense-row-actions"><button onClick={() => openEditExpense(row)} title="Edit expense" aria-label="Edit expense"><Edit3 size={14}/></button><button onClick={() => void removeExpense(row)} title="Delete expense" aria-label="Delete expense"><Trash2 size={14}/></button></div></td>
          </tr>) : <tr><td colSpan={6}><div className="expense-table-empty"><span><ShoppingBag size={22}/></span><strong>No expenses found</strong><p>{search || categoryFilter !== 'all' || groupFilter !== 'all' ? 'Try changing your search or filters.' : `No expenses recorded for ${monthLabel(selectedMonth)}.`}</p><button className="expense-link-action" onClick={openNewExpense}>Add your first expense <Plus size={13}/></button></div></td></tr>}
        </tbody>
      </table></div>}

      {tab === 'budgets' && <div className="expense-table-wrap"><table className="expense-table expense-budget-table">
        <thead><tr><th>Category</th><th>Planned budget</th><th>Spent</th><th>Remaining</th><th>Progress</th><th aria-label="Actions"/></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan={6}><div className="expense-table-empty">Loading budgets...</div></td></tr> : data?.budgets.length ? data.budgets.filter(row => !search || row.category?.name.toLowerCase().includes(search.toLowerCase())).map(row => {
            const remaining = row.planned_php - row.spent_php
            const percent = row.planned_php > 0 ? row.spent_php / row.planned_php * 100 : 0
            const over = remaining < 0
            return <tr key={row.id}>
              <td><span className="expense-category-pill"><i style={{ background: row.category?.color ?? '#94A3B8' }}/>{row.category?.name ?? 'Category'}</span></td>
              <td><strong>{peso(row.planned_php)}</strong></td>
              <td>{peso(row.spent_php)}</td>
              <td><strong className={over ? 'expense-over-text' : 'expense-remaining-text'}>{peso(remaining)}</strong></td>
              <td><div className="expense-budget-progress"><div className="expense-budget-progress-track"><span className={over ? 'over' : ''} style={{ width: `${Math.min(percent, 100)}%` }}/></div><small>{percent.toFixed(0)}%{over ? ' · Over' : ''}</small></div></td>
              <td><div className="expense-row-actions"><button onClick={() => openBudget(row)} title="Edit budget" aria-label="Edit budget"><Edit3 size={14}/></button></div></td>
            </tr>
          }) : <tr><td colSpan={6}><div className="expense-table-empty"><span><Gauge size={22}/></span><strong>No monthly budgets yet</strong><p>Set a limit for each category to monitor spending and remaining funds.</p><button className="expense-link-action" onClick={() => openBudget()}>Create a monthly budget <Plus size={13}/></button></div></td></tr>}
        </tbody>
      </table></div>}

      {tab === 'categories' && <div className="expense-table-wrap"><table className="expense-table expense-categories-table">
        <thead><tr><th>Category</th><th>Group</th><th>This month</th><th>Status</th><th aria-label="Actions"/></tr></thead>
        <tbody>
          {loading ? <tr><td colSpan={5}><div className="expense-table-empty">Loading categories...</div></td></tr> : visibleCategories.length ? visibleCategories.map(row => {
            const spent = data?.categorySpend.find(item => item.categoryId === row.id)?.totalPhp ?? 0
            return <tr key={row.id}>
              <td><span className="expense-category-pill"><i style={{ background: row.color ?? '#94A3B8' }}/>{row.name}</span></td>
              <td><span className={`expense-group-pill group-${row.category_group}`}>{groupLabel(row.category_group)}</span></td>
              <td>{peso(spent)}</td>
              <td><span className={`expense-status-pill ${row.is_active ? 'active' : 'inactive'}`}>{row.is_active ? 'Active' : 'Inactive'}</span></td>
              <td><div className="expense-row-actions"><button onClick={() => openEditCategory(row)} title="Edit category" aria-label="Edit category"><Edit3 size={14}/></button><button onClick={() => void toggleCategory(row)} title={row.is_active ? 'Deactivate category' : 'Activate category'} aria-label={row.is_active ? 'Deactivate category' : 'Activate category'}>{row.is_active ? <X size={14}/> : <Check size={14}/>}</button></div></td>
            </tr>
          }) : <tr><td colSpan={5}><div className="expense-table-empty"><span><Tag size={22}/></span><strong>No categories found</strong><p>Create categories like Groceries, Housing, Transport, Health and Entertainment.</p><button className="expense-link-action" onClick={openNewCategory}>Create category <Plus size={13}/></button></div></td></tr>}
        </tbody>
      </table></div>}

      <div className="expense-table-footer"><span>{tab === 'transactions' ? `${filteredTransactions.length} transaction(s) shown` : tab === 'budgets' ? `${data?.budgets.length ?? 0} budget(s) for this month` : `${visibleCategories.length} category(s) shown`}</span><span>All spending totals use the PHP equivalent stored by the database.</span></div>
    </section>

    {expenseModal && <div className="expense-modal-overlay"><section className="expense-modal" role="dialog" aria-modal="true" aria-labelledby="expense-form-title">
      <div className="expense-modal-heading"><div><p className="eyebrow">EXPENSE LEDGER</p><h2 id="expense-form-title">{editingExpense ? 'Edit expense' : 'Add expense'}</h2><p>Record money spent and assign it to a category.</p></div><button className="icon-button" onClick={() => setExpenseModal(false)} aria-label="Close"><X size={18}/></button></div>
      <form className="expense-form" onSubmit={event => void submitExpense(event)}>
        <label>Category<select value={expenseForm.categoryId} onChange={event => setExpenseForm(current => ({ ...current, categoryId: event.target.value }))}><option value="">Uncategorized</option>{(data?.categories ?? []).filter(category => category.is_active || category.id === expenseForm.categoryId).map(category => <option key={category.id} value={category.id}>{category.name} · {groupLabel(category.category_group)}</option>)}</select></label>
        <div className="expense-form-grid"><label>Amount spent<input type="number" min="0.01" step="0.01" value={expenseForm.amount} onChange={event => setExpenseForm(current => ({ ...current, amount: event.target.value }))} placeholder="0.00" required/></label><label>Currency<select value={expenseForm.currency} onChange={event => setCurrency(event.target.value)}>{CURRENCIES.map(currency => <option value={currency} key={currency}>{currency}</option>)}</select></label></div>
        <div className="expense-form-grid"><label>Transaction date<input type="date" value={expenseForm.transactionDate} onChange={event => setExpenseForm(current => ({ ...current, transactionDate: event.target.value }))} required/></label><label>Exchange rate to PHP<input type="number" min="0.000001" step="0.000001" value={expenseForm.exchangeRateToPhp} onChange={event => setExpenseForm(current => ({ ...current, exchangeRateToPhp: event.target.value }))} disabled={expenseForm.currency === 'PHP'} required/></label></div>
        {expenseForm.currency !== 'PHP' && <p className="expense-fx-note">Use the exchange rate on the date of purchase. Supabase calculates the PHP equivalent automatically.</p>}
        <label>Merchant<input value={expenseForm.merchant} onChange={event => setExpenseForm(current => ({ ...current, merchant: event.target.value }))} placeholder="e.g. Grocery store, utility provider"/></label>
        <label>Description <span className="expense-optional">Optional</span><input value={expenseForm.description} onChange={event => setExpenseForm(current => ({ ...current, description: event.target.value }))} placeholder="What was this expense for?"/></label>
        {expenseError && <p className="expense-form-error" role="alert">{expenseError}</p>}
        <div className="expense-modal-actions"><button type="button" className="button button-secondary" onClick={() => setExpenseModal(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={expenseSaving}>{expenseSaving ? 'Saving...' : <><Check size={14}/> {editingExpense ? 'Save changes' : 'Save expense'}</>}</button></div>
      </form>
    </section></div>}

    {categoryModal && <div className="expense-modal-overlay"><section className="expense-modal expense-modal-small" role="dialog" aria-modal="true" aria-labelledby="category-form-title">
      <div className="expense-modal-heading"><div><p className="eyebrow">SPENDING ORGANIZATION</p><h2 id="category-form-title">{editingCategory ? 'Edit category' : 'Create category'}</h2><p>Categories keep your budget and reports organized.</p></div><button className="icon-button" onClick={() => setCategoryModal(false)} aria-label="Close"><X size={18}/></button></div>
      <form className="expense-form" onSubmit={event => void submitCategory(event)}>
        <label>Category name<input value={categoryForm.name} onChange={event => setCategoryForm(current => ({ ...current, name: event.target.value }))} placeholder="e.g. Groceries" maxLength={80} required/></label>
        <div className="expense-form-grid"><label>Budget group<select value={categoryForm.categoryGroup} onChange={event => setCategoryForm(current => ({ ...current, categoryGroup: event.target.value as ExpenseCategoryGroup }))}>{GROUPS.map(group => <option value={group.value} key={group.value}>{group.label}</option>)}</select></label><label>Display color<span className="expense-color-field"><input type="color" value={categoryForm.color} onChange={event => setCategoryForm(current => ({ ...current, color: event.target.value }))}/><small>{categoryForm.color.toUpperCase()}</small></span></label></div>
        <label>Icon key <span className="expense-optional">Optional</span><input value={categoryForm.icon} onChange={event => setCategoryForm(current => ({ ...current, icon: event.target.value }))} placeholder="e.g. shopping-bag"/></label>
        {categoryError && <p className="expense-form-error" role="alert">{categoryError}</p>}
        <div className="expense-modal-actions"><button type="button" className="button button-secondary" onClick={() => setCategoryModal(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={categorySaving}>{categorySaving ? 'Saving...' : <><Check size={14}/> {editingCategory ? 'Save category' : 'Create category'}</>}</button></div>
      </form>
    </section></div>}

    {budgetModal && <div className="expense-modal-overlay"><section className="expense-modal expense-modal-small" role="dialog" aria-modal="true" aria-labelledby="budget-form-title">
      <div className="expense-modal-heading"><div><p className="eyebrow">MONTHLY PLANNING</p><h2 id="budget-form-title">{editingBudget ? 'Update monthly budget' : 'Set monthly budget'}</h2><p>Allocate a spending limit for {monthLabel(selectedMonth)}.</p></div><button className="icon-button" onClick={() => setBudgetModal(false)} aria-label="Close"><X size={18}/></button></div>
      <form className="expense-form" onSubmit={event => void submitBudget(event)}>
        <label>Expense category<select value={budgetForm.categoryId} onChange={event => setBudgetForm(current => ({ ...current, categoryId: event.target.value }))} required><option value="">Choose a category</option>{(data?.categories ?? []).filter(category => category.is_active || category.id === budgetForm.categoryId).map(category => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
        <label>Monthly budget (PHP)<input type="number" min="0" step="0.01" value={budgetForm.plannedAmount} onChange={event => setBudgetForm(current => ({ ...current, plannedAmount: event.target.value }))} placeholder="0.00" required/></label>
        <div className="expense-budget-helper"><CircleAlert size={14}/> Budgets are stored in PHP so they can be compared directly with actual expenses converted using each transaction's exchange rate.</div>
        <label>Notes <span className="expense-optional">Optional</span><textarea rows={3} value={budgetForm.notes} onChange={event => setBudgetForm(current => ({ ...current, notes: event.target.value }))} placeholder="Add a note for this month's allocation"/></label>
        {budgetError && <p className="expense-form-error" role="alert">{budgetError}</p>}
        <div className="expense-modal-actions"><button type="button" className="button button-secondary" onClick={() => setBudgetModal(false)}>Cancel</button><button type="submit" className="button button-primary" disabled={budgetSaving}>{budgetSaving ? 'Saving...' : <><Check size={14}/> Save budget</>}</button></div>
      </form>
    </section></div>}
  </div>
}
