export type DebtStatus = 'active' | 'paused' | 'paid_off' | 'closed'

export interface Debt {
  id: string
  creditor_name: string
  debt_name: string
  currency: string
  opening_balance: number
  opened_on: string
  annual_interest_rate: number
  minimum_monthly_payment: number
  extra_payment_target: number
  due_day: number | null
  status: DebtStatus
  notes: string | null
  created_at: string
  updated_at: string
  total_paid: number
  principal_paid: number
  interest_paid: number
  fees_paid: number
  remaining_balance: number
  repayment_progress: number
}
export interface DebtPlan {
  id: string
  debt_id: string
  month_start: string
  minimum_due: number
  extra_target: number
  due_date: string | null
  notes: string | null
  amount_paid: number
  minimum_remaining: number
  payment_status: 'no_minimum' | 'paid' | 'partial' | 'unpaid' | 'unplanned'
}
export interface DebtPayment {
  id: string
  debt_id: string
  debt_monthly_plan_id: string | null
  payment_date: string
  total_amount: number
  principal_paid: number
  interest_paid: number
  fees_paid: number
  reference_number: string | null
  notes: string | null
  created_at: string
  creditor_name: string
  debt_name: string
  currency: string
}
export interface CurrencyTotal { currency: string; amount: number }
export interface DebtOverview {
  debts: Debt[]
  plans: DebtPlan[]
  payments: DebtPayment[]
  outstandingByCurrency: CurrencyTotal[]
  paidThisMonthByCurrency: CurrencyTotal[]
  minimumRemainingByCurrency: CurrencyTotal[]
  activeDebtCount: number
  monthPaymentCount: number
}
export interface DebtInput {
  creditorName: string
  debtName: string
  currency: string
  openingBalance: number
  openedOn: string
  annualInterestRate: number
  minimumMonthlyPayment: number
  extraPaymentTarget: number
  dueDay: number | null
  status: DebtStatus
  notes: string
}
export interface DebtPlanInput {
  debtId: string
  monthStart: string
  minimumDue: number
  extraTarget: number
  dueDate: string | null
  notes: string
}
export interface DebtPaymentInput {
  debtId: string
  debtMonthlyPlanId: string | null
  paymentDate: string
  principalPaid: number
  interestPaid: number
  feesPaid: number
  referenceNumber: string
  notes: string
}
