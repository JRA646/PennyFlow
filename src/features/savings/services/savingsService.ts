import { supabase } from '../../../lib/supabase'
import type {
  SavingsContribution, SavingsContributionInput, SavingsGoal, SavingsGoalInput, SavingsGoalStatus,
  SavingsOverview,
} from '../types/savings.types'

const numeric = (value: number | string | null | undefined) => Number(value ?? 0)
const PAGE_SIZE = 1000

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

function validateDate(value: string, label: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('Choose a valid ' + label + '.')
  const [year, month, day] = value.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    throw new Error('Choose a valid ' + label + '.')
  }
}

function validateGoal(input: SavingsGoalInput) {
  const name = input.name.trim()
  const currency = normalizeCurrency(input.currency)
  if (!name) throw new Error('Enter a name for this savings goal.')
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error('Target amount must be greater than zero.')
  }
  if (input.targetDate) validateDate(input.targetDate, 'target date')
  if (!['active', 'paused', 'cancelled'].includes(input.status)) throw new Error('Choose a valid goal status.')
  return {
    name,
    target_amount: input.targetAmount,
    currency,
    target_date: input.targetDate || null,
    status: input.status,
    notes: input.notes.trim() || null,
  }
}

function validateContribution(input: SavingsContributionInput) {
  if (!input.goalId) throw new Error('Choose a savings goal.')
  validateDate(input.contributionDate, 'contribution date')
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('Contribution amount must be greater than zero.')
  }
  if (!Number.isFinite(input.exchangeRateToPhp) || input.exchangeRateToPhp <= 0) {
    throw new Error('Exchange rate to PHP must be greater than zero.')
  }
  return {
    savings_goal_id: input.goalId,
    contribution_date: input.contributionDate,
    amount: input.amount,
    exchange_rate_to_php: input.exchangeRateToPhp,
    notes: input.notes.trim() || null,
  }
}

async function getAllContributions(userId: string) {
  const rows: {
    id: string
    user_id: string
    savings_goal_id: string
    contribution_date: string
    amount: number
    currency: string
    exchange_rate_to_php: number
    amount_php: number | null
    notes: string | null
    created_at: string
  }[] = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase.from('pf_savings_contributions')
      .select('id, user_id, savings_goal_id, contribution_date, amount, currency, exchange_rate_to_php, amount_php, notes, created_at')
      .eq('user_id', userId)
      .order('contribution_date', { ascending: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1)
    if (error) throw error
    const page = data ?? []
    rows.push(...page)
    if (page.length < PAGE_SIZE) break
  }
  return rows
}

export async function getSavingsOverview(selectedMonth: string): Promise<SavingsOverview> {
  const userId = await requireUserId()
  if (!/^\d{4}-\d{2}$/.test(selectedMonth)) throw new Error('Choose a valid month.')

  const { data: goalRows, error: goalError } = await supabase.from('pf_savings_goals')
    .select('id, user_id, name, target_amount, currency, target_date, status, notes, created_at, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (goalError) throw goalError

  const contributionRows = await getAllContributions(userId)
  const goalMap = new Map((goalRows ?? []).map(goal => [goal.id, goal]))
  const totalsByGoal = new Map<string, number>()
  const countsByGoal = new Map<string, number>()
  let totalSavedPhp = 0
  let contributedThisMonthPhp = 0
  let currencyMismatchCount = 0

  const contributions: SavingsContribution[] = contributionRows.map(row => {
    const goal = goalMap.get(row.savings_goal_id)
    const amountPhp = numeric(row.amount_php)
    totalSavedPhp += amountPhp
    if (row.contribution_date.slice(0, 7) === selectedMonth) contributedThisMonthPhp += amountPhp

    if (goal) {
      countsByGoal.set(row.savings_goal_id, (countsByGoal.get(row.savings_goal_id) ?? 0) + 1)
      if (row.currency === goal.currency) {
        totalsByGoal.set(row.savings_goal_id, (totalsByGoal.get(row.savings_goal_id) ?? 0) + numeric(row.amount))
      } else {
        currencyMismatchCount += 1
      }
    }

    return {
      ...row,
      amount: numeric(row.amount),
      exchange_rate_to_php: numeric(row.exchange_rate_to_php),
      amount_php: amountPhp,
      goal_name: goal?.name ?? 'Unknown goal',
      goal_currency: goal?.currency ?? row.currency,
    }
  })

  const goals: SavingsGoal[] = (goalRows ?? []).map(row => {
    const currentSaved = totalsByGoal.get(row.id) ?? 0
    const target = numeric(row.target_amount)
    return {
      ...row,
      target_amount: target,
      status: row.status as SavingsGoalStatus,
      current_saved: currentSaved,
      progress_percent: target > 0 ? Math.min(100, currentSaved / target * 100) : 0,
      remaining_amount: Math.max(0, target - currentSaved),
      contribution_count: countsByGoal.get(row.id) ?? 0,
    }
  })

  return {
    goals,
    contributions,
    totalSavedPhp,
    contributedThisMonthPhp,
    activeGoalCount: goals.filter(goal => goal.status === 'active' && goal.current_saved < goal.target_amount).length,
    completedGoalCount: goals.filter(goal => goal.status === 'completed' || goal.current_saved >= goal.target_amount).length,
    currencyMismatchCount,
  }
}

export async function createSavingsGoal(input: SavingsGoalInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_savings_goals').insert({
    user_id: userId,
    ...validateGoal(input),
  })
  if (error) throw error
}

export async function updateSavingsGoal(id: string, input: SavingsGoalInput): Promise<void> {
  const userId = await requireUserId()
  const updates = validateGoal(input)
  const { data: current, error: currentError } = await supabase.from('pf_savings_goals')
    .select('currency').eq('id', id).eq('user_id', userId).maybeSingle()
  if (currentError) throw currentError
  if (!current) throw new Error('Savings goal not found or you do not have access to it.')

  if (current.currency !== updates.currency) {
    const { data: existing, error: contributionError } = await supabase.from('pf_savings_contributions')
      .select('id').eq('user_id', userId).eq('savings_goal_id', id).limit(1)
    if (contributionError) throw contributionError
    if (existing?.length) {
      throw new Error('Currency cannot be changed after contributions are recorded. Create a new goal instead.')
    }
  }

  const { error } = await supabase.from('pf_savings_goals')
    .update(updates).eq('id', id).eq('user_id', userId)
  if (error) throw error
}

async function getGoalForContribution(userId: string, goalId: string) {
  const { data, error } = await supabase.from('pf_savings_goals')
    .select('id, name, currency, target_amount, status')
    .eq('id', goalId).eq('user_id', userId).maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Savings goal not found or you do not have access to it.')
  if (data.status !== 'active') throw new Error('Only active savings goals can receive contributions. Resume the goal first.')
  return data
}

export async function createSavingsContribution(input: SavingsContributionInput): Promise<void> {
  const userId = await requireUserId()
  const validated = validateContribution(input)
  const goal = await getGoalForContribution(userId, input.goalId)

  const { data: previous, error: previousError } = await supabase.from('pf_savings_contributions')
    .select('amount').eq('user_id', userId).eq('savings_goal_id', input.goalId).eq('currency', goal.currency)
  if (previousError) throw previousError
  const currentSaved = (previous ?? []).reduce((sum, row) => sum + numeric(row.amount), 0)
  if (currentSaved >= numeric(goal.target_amount)) throw new Error('This goal has reached its target. Increase the target or create a new goal before adding more money.')
  const currency = normalizeCurrency(goal.currency)
  const exchangeRate = currency === 'PHP' ? 1 : input.exchangeRateToPhp

  const { error } = await supabase.from('pf_savings_contributions').insert({
    user_id: userId,
    ...validated,
    currency,
    exchange_rate_to_php: exchangeRate,
  })
  if (error) throw error
}

export async function updateSavingsContribution(id: string, input: SavingsContributionInput): Promise<void> {
  const userId = await requireUserId()
  const validated = validateContribution(input)
  const { data: current, error: currentError } = await supabase.from('pf_savings_contributions')
    .select('id, savings_goal_id').eq('id', id).eq('user_id', userId).maybeSingle()
  if (currentError) throw currentError
  if (!current) throw new Error('Contribution not found or you do not have access to it.')

  if (current.savings_goal_id !== input.goalId) {
    throw new Error('A contribution cannot be moved to a different goal. Delete it and record a new contribution instead.')
  }
  const { data: goal, error: goalError } = await supabase.from('pf_savings_goals')
    .select('id, name, currency, target_amount, status')
    .eq('id', input.goalId).eq('user_id', userId).maybeSingle()
  if (goalError) throw goalError
  if (!goal) throw new Error('Savings goal not found or you do not have access to it.')
  const currency = normalizeCurrency(goal.currency)
  const exchangeRate = currency === 'PHP' ? 1 : input.exchangeRateToPhp

  const { error } = await supabase.from('pf_savings_contributions')
    .update({ ...validated, currency, exchange_rate_to_php: exchangeRate })
    .eq('id', id).eq('user_id', userId)
  if (error) throw error
}

export async function deleteSavingsContribution(id: string): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_savings_contributions')
    .delete().eq('id', id).eq('user_id', userId)
  if (error) throw error
}

export async function deleteSavingsGoal(id: string): Promise<void> {
  const userId = await requireUserId()
  const { data: contributions, error: contributionError } = await supabase.from('pf_savings_contributions')
    .select('id')
    .eq('user_id', userId)
    .eq('savings_goal_id', id)
    .limit(1)
  if (contributionError) throw contributionError
  if (contributions?.length) {
    throw new Error('This goal has contribution history. Delete its contributions individually first, or mark the goal as Cancelled to preserve its history.')
  }

  const { error } = await supabase.from('pf_savings_goals')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}
