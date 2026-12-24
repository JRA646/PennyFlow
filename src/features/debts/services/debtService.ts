import { supabase } from '../../../lib/supabase'
import type {
  CurrencyTotal, Debt, DebtInput, DebtOverview, DebtPayment, DebtPaymentInput,
  DebtPlan, DebtPlanInput, DebtStatus,
} from '../types/debt.types'

const numeric = (value: number | string | null | undefined) => Number(value ?? 0)
const firstOfMonth = (month: string) => new Date(month + '-01T00:00:00')
const isoDate = (date: Date) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
].join('-')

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
function validateDebt(input: DebtInput) {
  const creditorName = input.creditorName.trim()
  const debtName = input.debtName.trim()
  if (!creditorName || !debtName) throw new Error('Creditor and debt names are required.')
  if (!Number.isFinite(input.openingBalance) || input.openingBalance < 0) throw new Error('Opening balance cannot be negative.')
  if (!Number.isFinite(input.annualInterestRate) || input.annualInterestRate < 0 || input.annualInterestRate > 100) {
    throw new Error('Interest rate must be between 0 and 100 percent.')
  }
  if (!Number.isFinite(input.minimumMonthlyPayment) || input.minimumMonthlyPayment < 0) throw new Error('Minimum monthly payment cannot be negative.')
  if (!Number.isFinite(input.extraPaymentTarget) || input.extraPaymentTarget < 0) throw new Error('Extra payment target cannot be negative.')
  if (input.dueDay !== null && (!Number.isInteger(input.dueDay) || input.dueDay < 1 || input.dueDay > 31)) {
    throw new Error('Due day must be between 1 and 31.')
  }
  if (!input.openedOn) throw new Error('Choose the date the debt was opened.')
  return {
    creditor_name: creditorName, debt_name: debtName, currency: normalizeCurrency(input.currency),
    opening_balance: input.openingBalance, opened_on: input.openedOn,
    annual_interest_rate: input.annualInterestRate, minimum_monthly_payment: input.minimumMonthlyPayment,
    extra_payment_target: input.extraPaymentTarget, due_day: input.dueDay,
    status: input.status, notes: input.notes.trim() || null,
  }
}

export async function getDebtOverview(selectedMonth: string): Promise<DebtOverview> {
  const userId = await requireUserId()
  if (!/^\d{4}-\d{2}$/.test(selectedMonth)) throw new Error('Choose a valid month.')
  const month = firstOfMonth(selectedMonth)
  const from = new Date(month.getFullYear(), month.getMonth() - 5, 1)
  const nextMonth = new Date(month.getFullYear(), month.getMonth() + 1, 1)
  const monthStart = isoDate(month)

  const [debtResult, summaryResult, planResult, statusResult, paymentResult] = await Promise.all([
    supabase.from('pf_debts')
      .select('id, creditor_name, debt_name, currency, opening_balance, opened_on, annual_interest_rate, minimum_monthly_payment, extra_payment_target, due_day, status, notes, created_at, updated_at')
      .eq('user_id', userId).order('status', { ascending: true }).order('created_at', { ascending: false }),
    supabase.from('pf_vw_debt_summary')
      .select('debt_id, user_id, total_paid, principal_paid, interest_paid, fees_paid, remaining_balance, repayment_progress')
      .eq('user_id', userId),
    supabase.from('pf_debt_monthly_plans')
      .select('id, debt_id, month_start, minimum_due, extra_target, due_date, notes')
      .eq('user_id', userId).eq('month_start', monthStart),
    supabase.from('pf_vw_debt_monthly_status')
      .select('plan_id, debt_id, user_id, amount_paid, minimum_remaining, payment_status')
      .eq('user_id', userId).eq('month_start', monthStart),
    supabase.from('pf_debt_payments')
      .select('id, debt_id, debt_monthly_plan_id, payment_date, total_amount, principal_paid, interest_paid, fees_paid, reference_number, notes, created_at')
      .eq('user_id', userId).gte('payment_date', isoDate(from)).lt('payment_date', isoDate(nextMonth))
      .order('payment_date', { ascending: false }).order('created_at', { ascending: false }).limit(1000),
  ])
  if (debtResult.error) throw debtResult.error
  if (summaryResult.error) throw summaryResult.error
  if (planResult.error) throw planResult.error
  if (statusResult.error) throw statusResult.error
  if (paymentResult.error) throw paymentResult.error

  const summaries = new Map((summaryResult.data ?? []).map(row => [row.debt_id ?? '', row]))
  const debts: Debt[] = (debtResult.data ?? []).map(row => {
    const summary = summaries.get(row.id)
    return {
      ...row,
      status: row.status as DebtStatus,
      opening_balance: numeric(row.opening_balance),
      annual_interest_rate: numeric(row.annual_interest_rate),
      minimum_monthly_payment: numeric(row.minimum_monthly_payment),
      extra_payment_target: numeric(row.extra_payment_target),
      total_paid: numeric(summary?.total_paid),
      principal_paid: numeric(summary?.principal_paid),
      interest_paid: numeric(summary?.interest_paid),
      fees_paid: numeric(summary?.fees_paid),
      remaining_balance: numeric(summary?.remaining_balance ?? row.opening_balance),
      repayment_progress: numeric(summary?.repayment_progress),
    }
  })
  const statuses = new Map((statusResult.data ?? []).map(row => [row.plan_id ?? '', row]))
  const plans: DebtPlan[] = (planResult.data ?? []).map(row => {
    const status = statuses.get(row.id)
    return {
      ...row,
      minimum_due: numeric(row.minimum_due),
      extra_target: numeric(row.extra_target),
      amount_paid: numeric(status?.amount_paid),
      minimum_remaining: numeric(status?.minimum_remaining),
      payment_status: (status?.payment_status ?? (numeric(row.minimum_due) === 0 ? 'no_minimum' : 'unpaid')) as DebtPlan['payment_status'],
    }
  })
  const debtMap = new Map(debts.map(debt => [debt.id, debt]))
  const payments: DebtPayment[] = (paymentResult.data ?? []).map(row => {
    const debt = debtMap.get(row.debt_id)
    return {
      ...row,
      total_amount: numeric(row.total_amount),
      principal_paid: numeric(row.principal_paid),
      interest_paid: numeric(row.interest_paid),
      fees_paid: numeric(row.fees_paid),
      creditor_name: debt?.creditor_name ?? 'Unknown creditor',
      debt_name: debt?.debt_name ?? 'Debt',
      currency: debt?.currency ?? 'PHP',
    }
  })
  const groupByCurrency = (items: { currency: string; amount: number }[]): CurrencyTotal[] => {
    const grouped = new Map<string, number>()
    for (const item of items) grouped.set(item.currency, (grouped.get(item.currency) ?? 0) + item.amount)
    return [...grouped.entries()].map(([currency, amount]) => ({ currency, amount })).sort((a, b) => a.currency.localeCompare(b.currency))
  }
  const outstandingByCurrency = groupByCurrency(debts
    .filter(debt => debt.status === 'active' || debt.status === 'paused')
    .map(debt => ({ currency: debt.currency, amount: debt.remaining_balance })))
  const paidThisMonthByCurrency = groupByCurrency(payments
    .filter(payment => payment.payment_date.slice(0, 7) === selectedMonth)
    .map(payment => ({ currency: payment.currency, amount: payment.total_amount })))
  const planCurrencies = new Map(debts.map(debt => [debt.id, debt.currency]))
  const minimumRemainingByCurrency = groupByCurrency(plans.map(plan => ({
    currency: planCurrencies.get(plan.debt_id) ?? 'PHP', amount: plan.minimum_remaining,
  })))
  return {
    debts, plans, payments, outstandingByCurrency, paidThisMonthByCurrency, minimumRemainingByCurrency,
    activeDebtCount: debts.filter(debt => debt.status === 'active').length,
    monthPaymentCount: payments.filter(payment => payment.payment_date.slice(0, 7) === selectedMonth).length,
  }
}

export async function createDebt(input: DebtInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_debts').insert({ user_id: userId, ...validateDebt(input) })
  if (error) throw error
}
export async function updateDebt(id: string, input: DebtInput): Promise<void> {
  const userId = await requireUserId()
  const validated = validateDebt(input)
  const { data: current, error: currentError } = await supabase.from('pf_debts')
    .select('currency').eq('id', id).eq('user_id', userId).maybeSingle()
  if (currentError) throw currentError
  if (!current) throw new Error('Debt not found or you do not have access to it.')

  if (current.currency !== validated.currency) {
    const { data: existingPayment, error: paymentError } = await supabase.from('pf_debt_payments')
      .select('id').eq('user_id', userId).eq('debt_id', id).limit(1)
    if (paymentError) throw paymentError
    if (existingPayment?.length) throw new Error('Currency cannot be changed after payments have been recorded. Create a new debt account instead.')
  }

  const { data: summary, error: summaryError } = await supabase.from('pf_vw_debt_summary')
    .select('principal_paid').eq('user_id', userId).eq('debt_id', id).maybeSingle()
  if (summaryError) throw summaryError
  const principalPaid = numeric(summary?.principal_paid)
  if (validated.opening_balance + 0.01 < principalPaid) {
    throw new Error('Opening balance cannot be lower than principal already recorded as paid.')
  }
  if (validated.status === 'paid_off' && validated.opening_balance - principalPaid > 0.01) {
    throw new Error('Record the remaining principal payment before marking this debt as paid off.')
  }

  const { error } = await supabase.from('pf_debts').update(validated).eq('id', id).eq('user_id', userId)
  if (error) throw error
}
export async function saveDebtPlan(input: DebtPlanInput): Promise<void> {
  const userId = await requireUserId()
  if (!input.debtId) throw new Error('Choose a debt.')
  if (!/^\d{4}-\d{2}-01$/.test(input.monthStart)) throw new Error('The plan month must start on the first day.')
  if (!Number.isFinite(input.minimumDue) || input.minimumDue < 0) throw new Error('Minimum due cannot be negative.')
  if (!Number.isFinite(input.extraTarget) || input.extraTarget < 0) throw new Error('Extra target cannot be negative.')
  const { error } = await supabase.from('pf_debt_monthly_plans').upsert({
    user_id: userId, debt_id: input.debtId, month_start: input.monthStart,
    minimum_due: input.minimumDue, extra_target: input.extraTarget,
    due_date: input.dueDate || null, notes: input.notes.trim() || null,
  }, { onConflict: 'user_id,debt_id,month_start' })
  if (error) throw error
}
function validatePayment(input: DebtPaymentInput) {
  if (!input.debtId) throw new Error('Choose a debt.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.paymentDate)) throw new Error('Choose a valid payment date.')
  const parts = [input.principalPaid, input.interestPaid, input.feesPaid]
  if (parts.some(value => !Number.isFinite(value) || value < 0)) throw new Error('Payment components cannot be negative.')
  const total = Math.round(parts.reduce((sum, value) => sum + value, 0) * 100) / 100
  if (total <= 0) throw new Error('Enter a payment amount greater than zero.')
  return { total_amount: total, principal_paid: input.principalPaid, interest_paid: input.interestPaid, fees_paid: input.feesPaid }
}
export async function createDebtPayment(input: DebtPaymentInput): Promise<void> {
  const userId = await requireUserId()
  const components = validatePayment(input)
  if (input.debtMonthlyPlanId) {
    const paymentMonth = input.paymentDate.slice(0, 7) + '-01'
    const { data: linkedPlan, error: planError } = await supabase.from('pf_debt_monthly_plans')
      .select('id')
      .eq('user_id', userId)
      .eq('id', input.debtMonthlyPlanId)
      .eq('debt_id', input.debtId)
      .eq('month_start', paymentMonth)
      .maybeSingle()
    if (planError) throw planError
    if (!linkedPlan) throw new Error('The selected monthly plan must belong to this debt and match the payment month.')
  }
  const { data: summary, error: summaryError } = await supabase.from('pf_vw_debt_summary')
    .select('remaining_balance').eq('user_id', userId).eq('debt_id', input.debtId).maybeSingle()
  if (summaryError) throw summaryError
  if (!summary) throw new Error('Debt not found or you do not have access to it.')
  if (components.principal_paid > numeric(summary.remaining_balance) + 0.01) {
    throw new Error('Principal paid cannot exceed the current outstanding principal balance.')
  }
  const { error } = await supabase.from('pf_debt_payments').insert({
    user_id: userId, debt_id: input.debtId, debt_monthly_plan_id: input.debtMonthlyPlanId,
    payment_date: input.paymentDate, ...components,
    reference_number: input.referenceNumber.trim() || null, notes: input.notes.trim() || null,
  })
  if (error) throw error
}
export async function deleteDebtPayment(id: string): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_debt_payments').delete().eq('id', id).eq('user_id', userId)
  if (error) throw error
}
