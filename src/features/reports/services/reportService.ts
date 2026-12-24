import { supabase } from '../../../lib/supabase'
import type {
  ReportBreakdownItem, ReportBudgetItem, ReportCurrencyTotal, ReportRecord,
  ReportTrendPoint, ReportsOverview,
} from '../types/report.types'

const PAGE_SIZE = 1000
const numeric = (value: number | string | null | undefined) => Number(value ?? 0)
const monthOf = (date: string) => date.slice(0, 7)
const firstRelation = <T,>(value: T | T[] | null): T | null =>
  Array.isArray(value) ? value[0] ?? null : value

function isoDate(date: Date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}
function firstOfMonth(month: string) {
  const parts = month.split('-').map(Number)
  return new Date(parts[0], parts[1] - 1, 1)
}
function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parts = value.split('-').map(Number)
  const parsed = new Date(parts[0], parts[1] - 1, parts[2])
  return parsed.getFullYear() === parts[0] && parsed.getMonth() === parts[1] - 1 && parsed.getDate() === parts[2]
}
function formatMonth(date: Date) {
  return new Intl.DateTimeFormat('en-PH', { month: 'short', year: '2-digit' }).format(date)
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user.id
}

async function fetchAllPages<T>(
  loadPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = []
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const result = await loadPage(offset, offset + PAGE_SIZE - 1)
    if (result.error) throw new Error(result.error.message)
    const page = result.data ?? []
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

export async function getReportsOverview(fromDate: string, toDate: string): Promise<ReportsOverview> {
  const userId = await requireUserId()
  if (!validDate(fromDate) || !validDate(toDate)) throw new Error('Choose a valid start and end date.')
  if (fromDate > toDate) throw new Error('The start date cannot be after the end date.')

  const startMonth = isoDate(firstOfMonth(monthOf(fromDate)))
  const endMonth = isoDate(firstOfMonth(monthOf(toDate)))
  const [
    incomeRows, expenseRows, debtRows, savingsRows, timesheetRows, budgetRows, jobResult,
  ] = await Promise.all([
    fetchAllPages((from, to) => supabase.from('pf_income_entries')
      .select('id, income_source_id, amount, currency, amount_php, received_date, description, pf_income_sources(name, source_type)')
      .eq('user_id', userId).gte('received_date', fromDate).lte('received_date', toDate)
      .order('received_date', { ascending: false }).order('id', { ascending: false }).range(from, to)),
    fetchAllPages((from, to) => supabase.from('pf_expense_transactions')
      .select('id, category_id, amount, currency, amount_php, transaction_date, merchant, description, pf_expense_categories(name, color, category_group)')
      .eq('user_id', userId).gte('transaction_date', fromDate).lte('transaction_date', toDate)
      .order('transaction_date', { ascending: false }).order('id', { ascending: false }).range(from, to)),
    fetchAllPages((from, to) => supabase.from('pf_debt_payments')
      .select('id, debt_id, payment_date, total_amount, principal_paid, interest_paid, fees_paid, notes, reference_number, pf_debts(creditor_name, debt_name, currency)')
      .eq('user_id', userId).gte('payment_date', fromDate).lte('payment_date', toDate)
      .order('payment_date', { ascending: false }).order('id', { ascending: false }).range(from, to)),
    fetchAllPages((from, to) => supabase.from('pf_savings_contributions')
      .select('id, savings_goal_id, contribution_date, amount, currency, amount_php, notes, pf_savings_goals(name)')
      .eq('user_id', userId).gte('contribution_date', fromDate).lte('contribution_date', toDate)
      .order('contribution_date', { ascending: false }).order('id', { ascending: false }).range(from, to)),
    fetchAllPages((from, to) => supabase.from('pf_timesheet_entries')
      .select('id, job_id, work_date, status, duration_minutes, rate_currency, earnings_native, earnings_php, notes')
      .eq('user_id', userId).gte('work_date', fromDate).lte('work_date', toDate)
      .order('work_date', { ascending: false }).order('id', { ascending: false }).range(from, to)),
    fetchAllPages((from, to) => supabase.from('pf_monthly_budgets')
      .select('id, category_id, month_start, planned_amount, currency, pf_expense_categories(name, color)')
      .eq('user_id', userId).gte('month_start', startMonth).lte('month_start', endMonth)
      .order('month_start', { ascending: true }).order('id', { ascending: true }).range(from, to)),
    supabase.from('pf_timesheet_jobs').select('id, name').eq('user_id', userId),
  ])
  if (jobResult.error) throw jobResult.error
  const jobNames = new Map((jobResult.data ?? []).map(job => [job.id, job.name]))

  let incomePhp = 0
  let expensesPhp = 0
  let savingsContributionsPhp = 0
  let timesheetEarningsPhp = 0
  let timesheetMinutes = 0
  const incomeBySource = new Map<string, ReportBreakdownItem>()
  const expensesByCategory = new Map<string, ReportBreakdownItem>()
  const debtByCurrency = new Map<string, ReportCurrencyTotal>()
  const trendByMonth = new Map<string, ReportTrendPoint>()
  const records: ReportRecord[] = []

  const start = firstOfMonth(monthOf(fromDate))
  const end = firstOfMonth(monthOf(toDate))
  for (let cursor = new Date(start); cursor <= end; cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)) {
    const key = isoDate(cursor).slice(0, 7)
    trendByMonth.set(key, { monthKey: key, month: formatMonth(cursor), incomePhp: 0, expensesPhp: 0, savingsPhp: 0 })
  }

  for (const row of incomeRows) {
    const amountPhp = numeric(row.amount_php)
    incomePhp += amountPhp
    const source = firstRelation(row.pf_income_sources)
    const key = row.income_source_id ?? 'unassigned'
    const item = incomeBySource.get(key) ?? {
      key, name: source?.name ?? 'Unassigned income', amountPhp: 0, transactionCount: 0, color: '#3478E5',
    }
    item.amountPhp += amountPhp
    item.transactionCount += 1
    incomeBySource.set(key, item)
    const point = trendByMonth.get(monthOf(row.received_date))
    if (point) point.incomePhp += amountPhp
    records.push({
      id: 'income-' + row.id, date: row.received_date, type: 'income',
      title: source?.name ?? row.description ?? 'Income received',
      detail: source?.source_type ? source.source_type.replace(/_/g, ' ') : 'Income',
      amount: numeric(row.amount), currency: row.currency, amountPhp,
      notes: row.description ?? '',
    })
  }

  for (const row of expenseRows) {
    const amountPhp = numeric(row.amount_php)
    expensesPhp += amountPhp
    const category = firstRelation(row.pf_expense_categories)
    const key = row.category_id ?? 'uncategorized'
    const item = expensesByCategory.get(key) ?? {
      key, name: category?.name ?? 'Uncategorized', amountPhp: 0, transactionCount: 0,
      color: category?.color ?? '#94A3B8',
    }
    item.amountPhp += amountPhp
    item.transactionCount += 1
    expensesByCategory.set(key, item)
    const point = trendByMonth.get(monthOf(row.transaction_date))
    if (point) point.expensesPhp += amountPhp
    records.push({
      id: 'expense-' + row.id, date: row.transaction_date, type: 'expense',
      title: row.merchant ?? row.description ?? category?.name ?? 'Expense',
      detail: category?.name ?? 'Uncategorized', amount: numeric(row.amount), currency: row.currency,
      amountPhp, notes: row.description ?? '',
    })
  }

  for (const row of savingsRows) {
    const amountPhp = numeric(row.amount_php)
    savingsContributionsPhp += amountPhp
    const goal = firstRelation(row.pf_savings_goals)
    const point = trendByMonth.get(monthOf(row.contribution_date))
    if (point) point.savingsPhp += amountPhp
    records.push({
      id: 'savings-' + row.id, date: row.contribution_date, type: 'savings',
      title: goal?.name ?? 'Savings contribution', detail: 'Savings contribution',
      amount: numeric(row.amount), currency: row.currency, amountPhp, notes: row.notes ?? '',
    })
  }

  for (const row of debtRows) {
    const debt = firstRelation(row.pf_debts)
    const currency = debt?.currency ?? 'PHP'
    const item = debtByCurrency.get(currency) ?? {
      currency, total: 0, principal: 0, interest: 0, fees: 0, paymentCount: 0,
    }
    item.total += numeric(row.total_amount)
    item.principal += numeric(row.principal_paid)
    item.interest += numeric(row.interest_paid)
    item.fees += numeric(row.fees_paid)
    item.paymentCount += 1
    debtByCurrency.set(currency, item)
    records.push({
      id: 'debt-' + row.id, date: row.payment_date, type: 'debt_payment',
      title: debt?.debt_name ?? 'Debt payment',
      detail: debt?.creditor_name ?? 'Debt repayment',
      amount: numeric(row.total_amount), currency, amountPhp: null,
      notes: row.notes ?? row.reference_number ?? '',
    })
  }

  for (const row of timesheetRows) {
    const earningsPhp = numeric(row.earnings_php)
    const durationMinutes = numeric(row.duration_minutes)
    timesheetEarningsPhp += earningsPhp
    timesheetMinutes += durationMinutes
    records.push({
      id: 'timesheet-' + row.id, date: row.work_date, type: 'timesheet',
      title: row.job_id ? jobNames.get(row.job_id) ?? 'Inactive job' : 'Unassigned legacy entry',
      detail: row.status === 'work' ? String(Math.floor(durationMinutes / 60)) + 'h ' + String(durationMinutes % 60) + 'm worked' : row.status,
      amount: numeric(row.earnings_native), currency: row.rate_currency, amountPhp: earningsPhp,
      notes: row.notes ?? '',
    })
  }

  const budgets: ReportBudgetItem[] = budgetRows.map(row => {
    const category = firstRelation(row.pf_expense_categories)
    const spentPhp = expenseRows
      .filter(expense => expense.category_id === row.category_id && monthOf(expense.transaction_date) === row.month_start.slice(0, 7))
      .reduce((sum, expense) => sum + numeric(expense.amount_php), 0)
    const plannedPhp = numeric(row.planned_amount)
    return {
      key: row.id, month: row.month_start.slice(0, 7), category: category?.name ?? 'Uncategorized',
      color: category?.color ?? '#94A3B8', plannedPhp, spentPhp,
      remainingPhp: plannedPhp - spentPhp,
      utilizationPercent: plannedPhp > 0 ? spentPhp / plannedPhp * 100 : spentPhp > 0 ? 100 : 0,
    }
  })

  records.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  return {
    fromDate, toDate, incomePhp, expensesPhp,
    operatingCashFlowPhp: incomePhp - expensesPhp,
    savingsContributionsPhp, timesheetEarningsPhp, timesheetHours: timesheetMinutes / 60,
    debtPaymentsByCurrency: [...debtByCurrency.values()].sort((a, b) => a.currency.localeCompare(b.currency)),
    trend: [...trendByMonth.values()],
    expensesByCategory: [...expensesByCategory.values()].sort((a, b) => b.amountPhp - a.amountPhp),
    incomeBySource: [...incomeBySource.values()].sort((a, b) => b.amountPhp - a.amountPhp),
    budgets,
    budgetPlannedPhp: budgets.reduce((sum, budget) => sum + budget.plannedPhp, 0),
    budgetSpentPhp: budgets.reduce((sum, budget) => sum + budget.spentPhp, 0),
    records,
    counts: {
      income: incomeRows.length, expenses: expenseRows.length, debtPayments: debtRows.length,
      savings: savingsRows.length, timesheetEntries: timesheetRows.length,
    },
  }
}
