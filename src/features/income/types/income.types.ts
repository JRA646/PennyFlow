export type IncomeSourceType = 'employment' | 'contract' | 'freelance' | 'business' | 'investment' | 'other'

export interface IncomeSource {
  id: string
  name: string
  source_type: IncomeSourceType
  currency: string
  expected_monthly_amount: number
  is_recurring: boolean
  is_active: boolean
  notes: string | null
  created_at: string
}

export interface IncomeEntry {
  id: string
  income_source_id: string | null
  amount: number
  currency: string
  exchange_rate_to_php: number
  amount_php: number | null
  received_date: string
  description: string | null
  reference_number: string | null
  created_at: string
  source: Pick<IncomeSource, 'id' | 'name' | 'source_type' | 'currency'> | null
}

export interface MonthlyIncomePoint {
  month: string
  monthKey: string
  total: number
}

export interface IncomeSourceSummary {
  sourceId: string | null
  name: string
  type: IncomeSourceType | 'other'
  totalPhp: number
  transactions: number
}

export interface IncomeOverview {
  entries: IncomeEntry[]
  sources: IncomeSource[]
  monthlyTrend: MonthlyIncomePoint[]
  sourceSummary: IncomeSourceSummary[]
  monthTotalPhp: number
  transactionCount: number
  activeSourceCount: number
  averageEntryPhp: number
}

export interface IncomeEntryInput {
  incomeSourceId: string | null
  amount: number
  currency: string
  exchangeRateToPhp: number
  receivedDate: string
  description: string
  referenceNumber: string
}

export interface IncomeSourceInput {
  name: string
  sourceType: IncomeSourceType
  currency: string
  expectedMonthlyAmount: number
  isRecurring: boolean
  notes: string
}
