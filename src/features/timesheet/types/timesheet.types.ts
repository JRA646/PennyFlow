export type TimesheetStatus = 'work' | 'leave' | 'restday'

export interface TimesheetJob {
  id: string
  name: string
  hourly_rate: number
  rate_currency: string
  exchange_rate_to_php: number
  is_active: boolean
  notes: string | null
  created_at: string
  updated_at: string
}

export interface TimesheetEntry {
  id: string
  job_id: string | null
  job_name: string
  work_date: string
  status: TimesheetStatus
  duration_minutes: number
  hourly_rate: number
  rate_currency: string
  exchange_rate_to_php: number
  earnings_native: number | null
  earnings_php: number | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface TimesheetTrendPoint {
  month: string
  monthKey: string
  hours: number
  earningsPhp: number
}

export interface TimesheetCurrencyTotal {
  currency: string
  amount: number
}

export interface TimesheetOverview {
  entries: TimesheetEntry[]
  jobs: TimesheetJob[]
  monthlyTrend: TimesheetTrendPoint[]
  nativeEarningsByCurrency: TimesheetCurrencyTotal[]
  monthHours: number
  monthEarningsPhp: number
  workDays: number
  leaveDays: number
  restDays: number
  activeJobCount: number
}

export interface TimesheetJobInput {
  name: string
  hourlyRate: number
  rateCurrency: string
  exchangeRateToPhp: number
  notes: string
}

export interface TimesheetEntryInput {
  jobId: string
  workDate: string
  status: TimesheetStatus
  hours: number
  minutes: number
  notes: string
}
