import { supabase } from '../../../lib/supabase'
import type {
  CategorySpendSummary,
  ExpenseCategory,
  ExpenseCategoryInput,
  ExpenseOverview,
  ExpenseTransaction,
  ExpenseTransactionInput,
  ExpenseTrendPoint,
  ExpenseCategoryGroup,
  MonthlyBudget,
  MonthlyBudgetInput,
} from '../types/expense.types'

const amount = (value: number | string | null | undefined) => Number(value ?? 0)
const dateOnly = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const monthDate = (month: string) => new Date(`${month}-01T00:00:00`)
const monthOf = (date: string) => date.slice(0, 7)
const firstRelation = <T,>(value: T | T[] | null): T | null =>
  Array.isArray(value) ? value[0] ?? null : value

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user.id
}

function normalizeCurrency(value: string) {
  const currency = value.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a 3-letter code, such as PHP or USD.')
  return currency
}

function validateExpense(input: ExpenseTransactionInput) {
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.')
  if (!Number.isFinite(input.exchangeRateToPhp) || input.exchangeRateToPhp <= 0) {
    throw new Error('Exchange rate to PHP must be greater than zero.')
  }
  if (!input.transactionDate) throw new Error('Choose the transaction date.')
  return {
    category_id: input.categoryId || null,
    amount: input.amount,
    currency: normalizeCurrency(input.currency),
    exchange_rate_to_php: input.exchangeRateToPhp,
    transaction_date: input.transactionDate,
    merchant: input.merchant.trim() || null,
    description: input.description.trim() || null,
  }
}

export async function getExpenseOverview(selectedMonth: string): Promise<ExpenseOverview> {
  const userId = await requireUserId()
  const selected = monthDate(selectedMonth)
  const chartStart = new Date(selected.getFullYear(), selected.getMonth() - 5, 1)
  const nextMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 1)
  const from = dateOnly(chartStart)
  const to = dateOnly(nextMonth)
  const monthStart = dateOnly(selected)

  const [categoryResult, transactionResult, budgetResult] = await Promise.all([
    supabase.from('pf_expense_categories')
      .select('id, name, category_group, color, icon, is_active, created_at')
      .eq('user_id', userId)
      .order('is_active', { ascending: false })
      .order('name', { ascending: true }),
    supabase.from('pf_expense_transactions')
      .select('id, category_id, amount, currency, exchange_rate_to_php, amount_php, transaction_date, merchant, description, receipt_path, created_at, pf_expense_categories(id, name, category_group, color)')
      .eq('user_id', userId)
      .gte('transaction_date', from)
      .lt('transaction_date', to)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(2000),
    supabase.from('pf_monthly_budgets')
      .select('id, category_id, month_start, planned_amount, currency, notes, pf_expense_categories(id, name, category_group, color)')
      .eq('user_id', userId)
      .eq('month_start', monthStart)
      .order('created_at', { ascending: true }),
  ])

  if (categoryResult.error) throw categoryResult.error
  if (transactionResult.error) throw transactionResult.error
  if (budgetResult.error) throw budgetResult.error

  const categories: ExpenseCategory[] = (categoryResult.data ?? []).map(row => ({
    ...row,
    category_group: row.category_group as ExpenseCategoryGroup,
  }))

  const transactions: ExpenseTransaction[] = (transactionResult.data ?? []).map(row => {
    const category = firstRelation(row.pf_expense_categories)
    return {
      ...row,
      amount: amount(row.amount),
      exchange_rate_to_php: amount(row.exchange_rate_to_php),
      amount_php: row.amount_php === null ? null : amount(row.amount_php),
      category: category ? {
        id: category.id,
        name: category.name,
        category_group: category.category_group as ExpenseCategoryGroup,
        color: category.color,
      } : null,
    }
  })

  const monthTransactions = transactions.filter(row => monthOf(row.transaction_date) === selectedMonth)
  const selectedCategorySpend = new Map<string, CategorySpendSummary>()
  for (const row of monthTransactions) {
    const category = row.category
    const key = row.category_id ?? 'uncategorized'
    const current = selectedCategorySpend.get(key)
    if (current) {
      current.totalPhp += amount(row.amount_php)
      current.transactions += 1
    } else {
      selectedCategorySpend.set(key, {
        categoryId: row.category_id,
        name: category?.name ?? 'Uncategorized',
        group: category?.category_group ?? 'other',
        color: category?.color ?? '#94A3B8',
        totalPhp: amount(row.amount_php),
        transactions: 1,
      })
    }
  }

  const trendMap = new Map<string, ExpenseTrendPoint>()
  for (let index = 0; index < 6; index += 1) {
    const date = new Date(chartStart.getFullYear(), chartStart.getMonth() + index, 1)
    const key = dateOnly(date).slice(0, 7)
    trendMap.set(key, {
      month: new Intl.DateTimeFormat('en-PH', { month: 'short' }).format(date),
      monthKey: key,
      total: 0,
    })
  }
  for (const row of transactions) {
    const point = trendMap.get(monthOf(row.transaction_date))
    if (point) point.total += amount(row.amount_php)
  }

  const budgets: MonthlyBudget[] = (budgetResult.data ?? []).map(row => {
    const category = firstRelation(row.pf_expense_categories)
    const plannedAmount = amount(row.planned_amount)
    const currency = row.currency
    // Budgets are entered in PHP so they compare consistently with generated amount_php values.
    const plannedPhp = plannedAmount
    const spentPhp = monthTransactions
      .filter(transaction => transaction.category_id === row.category_id)
      .reduce((sum, transaction) => sum + amount(transaction.amount_php), 0)
    return {
      id: row.id,
      category_id: row.category_id,
      month_start: row.month_start,
      planned_amount: plannedAmount,
      currency,
      notes: row.notes,
      category: category ? {
        id: category.id,
        name: category.name,
        category_group: category.category_group as ExpenseCategoryGroup,
        color: category.color,
      } : null,
      spent_php: spentPhp,
      planned_php: plannedPhp,
    }
  })

  const monthExpensesPhp = monthTransactions.reduce((sum, row) => sum + amount(row.amount_php), 0)
  const budgetTotalPhp = budgets.reduce((sum, row) => sum + row.planned_php, 0)
  const budgetSpentPhp = budgets.reduce((sum, row) => sum + row.spent_php, 0)

  return {
    transactions,
    categories,
    budgets,
    trend: [...trendMap.values()],
    categorySpend: [...selectedCategorySpend.values()].sort((a, b) => b.totalPhp - a.totalPhp),
    monthExpensesPhp,
    budgetTotalPhp,
    budgetSpentPhp,
    budgetRemainingPhp: budgetTotalPhp - budgetSpentPhp,
    transactionCount: monthTransactions.length,
    averageExpensePhp: monthTransactions.length ? monthExpensesPhp / monthTransactions.length : 0,
  }
}

export async function createExpenseTransaction(input: ExpenseTransactionInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_expense_transactions').insert({
    user_id: userId,
    ...validateExpense(input),
  })
  if (error) throw error
}

export async function updateExpenseTransaction(id: string, input: ExpenseTransactionInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_expense_transactions')
    .update(validateExpense(input))
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function deleteExpenseTransaction(id: string): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_expense_transactions')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function createExpenseCategory(input: ExpenseCategoryInput): Promise<void> {
  const userId = await requireUserId()
  const name = input.name.trim()
  if (!name) throw new Error('Enter a category name.')
  const { error } = await supabase.from('pf_expense_categories').insert({
    user_id: userId,
    name,
    category_group: input.categoryGroup,
    color: input.color,
    icon: input.icon.trim() || null,
    is_active: true,
  })
  if (error) throw error
}

export async function updateExpenseCategory(id: string, input: ExpenseCategoryInput): Promise<void> {
  const userId = await requireUserId()
  const name = input.name.trim()
  if (!name) throw new Error('Enter a category name.')
  const { error } = await supabase.from('pf_expense_categories')
    .update({
      name,
      category_group: input.categoryGroup,
      color: input.color,
      icon: input.icon.trim() || null,
    })
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function setExpenseCategoryActive(id: string, isActive: boolean): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_expense_categories')
    .update({ is_active: isActive })
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function saveMonthlyBudget(input: MonthlyBudgetInput): Promise<void> {
  const userId = await requireUserId()
  if (!input.categoryId) throw new Error('Choose a category for this budget.')
  if (normalizeCurrency(input.currency) !== 'PHP') throw new Error('Monthly budgets must be in PHP because actual expenses are compared using their PHP equivalents.')
  if (!Number.isFinite(input.plannedAmount) || input.plannedAmount < 0) {
    throw new Error('Budget amount cannot be negative.')
  }
  if (!/^d{4}-d{2}-01$/.test(input.monthStart)) {
    throw new Error('The budget month must start on the first day of the month.')
  }
  const { error } = await supabase.from('pf_monthly_budgets').upsert({
    user_id: userId,
    category_id: input.categoryId,
    month_start: input.monthStart,
    planned_amount: input.plannedAmount,
    currency: normalizeCurrency(input.currency),
    notes: input.notes.trim() || null,
  }, { onConflict: 'user_id,category_id,month_start' })
  if (error) throw error
}
