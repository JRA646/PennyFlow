export interface CashFlowPoint {
  month: string
  income: number
  expenses: number
}
export interface BudgetItem {
  id: string
  name: string
  color: string
  planned: number
  spent: number
}
export interface RecentActivity {
  id: string
  title: string
  subtitle: string
  date: string
  amount: number
  kind: 'income' | 'expense' | 'debt' | 'savings'
}
export interface DashboardOverview {
  income: number
  expenses: number
  debtBalance: number
  debtPaid: number
  savings: number
  timesheetMinutes: number
  timesheetEarnings: number
  cashFlow: CashFlowPoint[]
  budgets: BudgetItem[]
  recent: RecentActivity[]
}
export interface DashboardQuickEntryOptions {
  incomeSources: Array<{ id: string; name: string; currency: string }>
  expenseCategories: Array<{ id: string; name: string; category_group: string }>
}
