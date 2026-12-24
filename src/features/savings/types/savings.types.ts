export type SavingsGoalStatus = 'active' | 'paused' | 'completed' | 'cancelled'

export interface SavingsGoal {
  id: string
  user_id: string
  name: string
  target_amount: number
  currency: string
  target_date: string | null
  status: SavingsGoalStatus
  notes: string | null
  created_at: string
  updated_at: string
  current_saved: number
  progress_percent: number
  remaining_amount: number
  contribution_count: number
}

export interface SavingsContribution {
  id: string
  user_id: string
  savings_goal_id: string
  contribution_date: string
  amount: number
  currency: string
  exchange_rate_to_php: number
  amount_php: number
  notes: string | null
  created_at: string
  goal_name: string
  goal_currency: string
}

export interface SavingsGoalInput {
  name: string
  targetAmount: number
  currency: string
  targetDate: string | null
  status: Exclude<SavingsGoalStatus, 'completed'>
  notes: string
}

export interface SavingsContributionInput {
  goalId: string
  contributionDate: string
  amount: number
  exchangeRateToPhp: number
  notes: string
}

export interface SavingsOverview {
  goals: SavingsGoal[]
  contributions: SavingsContribution[]
  totalSavedPhp: number
  contributedThisMonthPhp: number
  activeGoalCount: number
  completedGoalCount: number
  currencyMismatchCount: number
}
