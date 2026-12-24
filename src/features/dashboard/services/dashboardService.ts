import { supabase } from '../../../lib/supabase'
import type { BudgetItem, CashFlowPoint, CreateTransactionInput, DashboardOverview, RecentActivity } from '../types/dashboard.types'

const amount = (value: number | string | null | undefined) => Number(value ?? 0)
const toIsoDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const monthOf = (date: string) => date.slice(0, 7)
const firstOfMonth = (month: string) => new Date(`${month}-01T00:00:00`)
const firstRelation = <T,>(value: T | T[] | null): T | null => Array.isArray(value) ? value[0] ?? null : value

export async function getDashboardOverview(selectedMonth: string): Promise<DashboardOverview> {
  const { data: authData, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError
  const userId = authData.user?.id
  if (!userId) throw new Error('Your session has expired. Please sign in again.')

  const selected = firstOfMonth(selectedMonth)
  const chartStart = new Date(selected.getFullYear(), selected.getMonth() - 5, 1)
  const nextMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 1)
  const from = toIsoDate(chartStart)
  const to = toIsoDate(nextMonth)
  const selectedFrom = toIsoDate(selected)
  const selectedTo = toIsoDate(nextMonth)

  const [incomeResult, expenseResult, debtResult, debtPaymentResult, timesheetResult, savingsResult, budgetResult] = await Promise.all([
    supabase.from('pf_income_entries')
      .select('id, amount_php, received_date, description, pf_income_sources(name)')
      .gte('received_date', from).lt('received_date', to)
      .order('received_date', { ascending: false }),
    supabase.from('pf_expense_transactions')
      .select('id, category_id, amount_php, transaction_date, description, merchant, pf_expense_categories(name, color)')
      .gte('transaction_date', from).lt('transaction_date', to)
      .order('transaction_date', { ascending: false }),
    supabase.from('pf_vw_debt_summary')
      .select('debt_id, remaining_balance')
      .eq('user_id', userId),
    supabase.from('pf_debt_payments')
      .select('id, total_amount, payment_date, pf_debts(creditor_name, debt_name), pf_debt_monthly_plans(minimum_due, due_date, month_start)')
      .gte('payment_date', selectedFrom).lt('payment_date', selectedTo)
      .order('payment_date', { ascending: false }),
    supabase.from('pf_timesheet_entries')
      .select('duration_minutes, earnings_php')
      .gte('work_date', selectedFrom).lt('work_date', selectedTo),
    supabase.from('pf_savings_contributions')
      .select('id, amount_php, contribution_date, pf_savings_goals(name)')
      .gte('contribution_date', selectedFrom).lt('contribution_date', selectedTo),
    supabase.from('pf_monthly_budgets')
      .select('id, category_id, planned_amount, pf_expense_categories(name, color)')
      .eq('month_start', selectedFrom)
      .order('created_at', { ascending: true }),
  ])

  const results = [incomeResult, expenseResult, debtResult, debtPaymentResult, timesheetResult, savingsResult, budgetResult]
  const failed = results.find(result => result.error)
  if (failed?.error) throw failed.error

  const incomes = incomeResult.data ?? []
  const expenses = expenseResult.data ?? []
  const selectedIncome = incomes.filter(row => monthOf(row.received_date) === selectedMonth)
  const selectedExpenses = expenses.filter(row => monthOf(row.transaction_date) === selectedMonth)

  const chartMap = new Map<string, CashFlowPoint>()
  for (let index = 0; index < 6; index += 1) {
    const date = new Date(chartStart.getFullYear(), chartStart.getMonth() + index, 1)
    chartMap.set(toIsoDate(date).slice(0, 7), {
      month: new Intl.DateTimeFormat('en-PH', { month: 'short' }).format(date),
      income: 0,
      expenses: 0,
    })
  }
  for (const row of incomes) {
    const point = chartMap.get(monthOf(row.received_date))
    if (point) point.income += amount(row.amount_php)
  }
  for (const row of expenses) {
    const point = chartMap.get(monthOf(row.transaction_date))
    if (point) point.expenses += amount(row.amount_php)
  }

  const spentByCategory = new Map<string, number>()
  for (const row of selectedExpenses) {
    const category = firstRelation(row.pf_expense_categories)
    if (category && row.category_id) spentByCategory.set(row.category_id, (spentByCategory.get(row.category_id) ?? 0) + amount(row.amount_php))
  }
  const budgets: BudgetItem[] = (budgetResult.data ?? []).map(row => {
    const category = firstRelation(row.pf_expense_categories)
    const name = category?.name ?? 'Uncategorized'
    return { id: row.id, name, color: category?.color ?? '#3478E5', planned: amount(row.planned_amount), spent: spentByCategory.get(row.category_id) ?? 0 }
  })

  const recent: RecentActivity[] = [
    ...selectedIncome.map(row => {
      const source = firstRelation(row.pf_income_sources)
      return { id: `income-${row.id}`, title: source?.name ?? row.description ?? 'Income received', subtitle: 'Income', date: row.received_date, amount: amount(row.amount_php), kind: 'income' as const }
    }),
    ...selectedExpenses.map(row => {
      const category = firstRelation(row.pf_expense_categories)
      return { id: `expense-${row.id}`, title: row.merchant ?? row.description ?? category?.name ?? 'Expense', subtitle: category?.name ?? 'Expense', date: row.transaction_date, amount: -amount(row.amount_php), kind: 'expense' as const }
    }),
    ...(debtPaymentResult.data ?? []).map(row => {
      const debt = firstRelation(row.pf_debts)
      const plan = firstRelation(row.pf_debt_monthly_plans)
      return { id: `debt-${row.id}`, title: debt?.creditor_name ?? debt?.debt_name ?? 'Debt payment', subtitle: plan ? 'Planned debt payment' : 'Debt repayment', date: row.payment_date, amount: -amount(row.total_amount), kind: 'debt' as const }
    }),
    ...(savingsResult.data ?? []).map(row => {
      const goal = firstRelation(row.pf_savings_goals)
      return { id: `saving-${row.id}`, title: goal?.name ?? 'Savings contribution', subtitle: 'Savings goal', date: row.contribution_date, amount: -amount(row.amount_php), kind: 'savings' as const }
    }),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8)

  return {
    income: selectedIncome.reduce((sum, row) => sum + amount(row.amount_php), 0),
    expenses: selectedExpenses.reduce((sum, row) => sum + amount(row.amount_php), 0),
    debtBalance: (debtResult.data ?? []).reduce((sum, row) => sum + amount(row.remaining_balance), 0),
    debtPaid: (debtPaymentResult.data ?? []).reduce((sum, row) => sum + amount(row.total_amount), 0),
    savings: (savingsResult.data ?? []).reduce((sum, row) => sum + amount(row.amount_php), 0),
    timesheetMinutes: (timesheetResult.data ?? []).reduce((sum, row) => sum + Number(row.duration_minutes ?? 0), 0),
    timesheetEarnings: (timesheetResult.data ?? []).reduce((sum, row) => sum + amount(row.earnings_php), 0),
    cashFlow: [...chartMap.values()],
    budgets,
    recent,
  }
}

export async function createTransaction(input: CreateTransactionInput): Promise<void> {
  const { data, error: authError } = await supabase.auth.getUser()
  if (authError) throw authError
  const userId = data.user?.id
  if (!userId) throw new Error('Please sign in before adding a transaction.')
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.')

  if (input.kind === 'income') {
    const { error } = await supabase.from('pf_income_entries').insert({
      user_id: userId, amount: input.amount, currency: 'PHP', exchange_rate_to_php: 1,
      received_date: input.date, description: input.description.trim() || null,
    })
    if (error) throw error
    return
  }
  const { error } = await supabase.from('pf_expense_transactions').insert({
    user_id: userId, amount: input.amount, currency: 'PHP', exchange_rate_to_php: 1,
    transaction_date: input.date, merchant: input.merchant?.trim() || null,
    description: input.description.trim() || null,
  })
  if (error) throw error
}
