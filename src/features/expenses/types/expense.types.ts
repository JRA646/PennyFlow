export type ExpenseCategoryGroup = 'needs' | 'wants' | 'savings' | 'giving' | 'debt' | 'other'

export interface ExpenseCategory {
  id: string
  name: string
  category_group: ExpenseCategoryGroup
  color: string | null
  icon: string | null
  is_active: boolean
  created_at: string
}

export interface ExpenseTransaction {
  id: string
  category_id: string | null
  amount: number
  currency: string
  exchange_rate_to_php: number
  amount_php: number | null
  transaction_date: string
  merchant: string | null
  description: string | null
  receipt_path: string | null
  created_at: string
  category: Pick<ExpenseCategory, 'id' | 'name' | 'category_group' | 'color'> | null
}

export interface MonthlyBudget {
  id: string
  category_id: string
  month_start: string
  planned_amount: number
  currency: string
  notes: string | null
  category: Pick<ExpenseCategory, 'id' | 'name' | 'category_group' | 'color'> | null
  spent_php: number
  planned_php: number
}

export interface ExpenseTrendPoint {
  month: string
  monthKey: string
  total: number
}

export interface CategorySpendSummary {
  categoryId: string | null
  name: string
  group: ExpenseCategoryGroup | 'other'
  color: string
  totalPhp: number
  transactions: number
}

export interface ExpenseOverview {
  transactions: ExpenseTransaction[]
  categories: ExpenseCategory[]
  budgets: MonthlyBudget[]
  trend: ExpenseTrendPoint[]
  categorySpend: CategorySpendSummary[]
  monthExpensesPhp: number
  budgetTotalPhp: number
  budgetSpentPhp: number
  budgetRemainingPhp: number
  transactionCount: number
  averageExpensePhp: number
}

export interface ExpenseTransactionInput {
  categoryId: string | null
  amount: number
  currency: string
  exchangeRateToPhp: number
  transactionDate: string
  merchant: string
  description: string
}

export interface ExpenseCategoryInput {
  name: string
  categoryGroup: ExpenseCategoryGroup
  color: string
  icon: string
}

export interface MonthlyBudgetInput {
  categoryId: string
  monthStart: string
  plannedAmount: number
  currency: string
  notes: string
}
