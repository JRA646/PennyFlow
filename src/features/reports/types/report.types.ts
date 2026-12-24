export type ReportRecordType = 'income' | 'expense' | 'debt_payment' | 'savings' | 'timesheet'

export interface ReportRecord {
  id: string
  date: string
  type: ReportRecordType
  title: string
  detail: string
  amount: number
  currency: string
  amountPhp: number | null
  notes: string
}
export interface ReportTrendPoint {
  monthKey: string
  month: string
  incomePhp: number
  expensesPhp: number
  savingsPhp: number
}
export interface ReportBreakdownItem {
  key: string
  name: string
  amountPhp: number
  transactionCount: number
  color: string
}
export interface ReportCurrencyTotal {
  currency: string
  total: number
  principal: number
  interest: number
  fees: number
  paymentCount: number
}
export interface ReportBudgetItem {
  key: string
  month: string
  category: string
  color: string
  plannedPhp: number
  spentPhp: number
  remainingPhp: number
  utilizationPercent: number
}
export interface ReportsOverview {
  fromDate: string
  toDate: string
  incomePhp: number
  expensesPhp: number
  operatingCashFlowPhp: number
  savingsContributionsPhp: number
  timesheetEarningsPhp: number
  timesheetHours: number
  debtPaymentsByCurrency: ReportCurrencyTotal[]
  trend: ReportTrendPoint[]
  expensesByCategory: ReportBreakdownItem[]
  incomeBySource: ReportBreakdownItem[]
  budgets: ReportBudgetItem[]
  budgetPlannedPhp: number
  budgetSpentPhp: number
  records: ReportRecord[]
  counts: {
    income: number
    expenses: number
    debtPayments: number
    savings: number
    timesheetEntries: number
  }
}
