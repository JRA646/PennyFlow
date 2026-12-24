import { supabase } from '../../../lib/supabase'
import type {
  IncomeEntry,
  IncomeEntryInput,
  IncomeOverview,
  IncomeSource,
  IncomeSourceInput,
  IncomeSourceSummary,
  IncomeSourceType,
  MonthlyIncomePoint,
} from '../types/income.types'

const toAmount = (value: number | string | null | undefined) => Number(value ?? 0)
const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
const firstOfMonth = (month: string) => new Date(`${month}-01T00:00:00`)
const monthOf = (date: string) => date.slice(0, 7)
const relation = <T,>(value: T | T[] | null): T | null =>
  Array.isArray(value) ? value[0] ?? null : value

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user.id
}

function validateCurrency(value: string) {
  const currency = value.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a valid 3-letter code, such as PHP or USD.')
  return currency
}

function validateEntry(input: IncomeEntryInput) {
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.')
  if (!Number.isFinite(input.exchangeRateToPhp) || input.exchangeRateToPhp <= 0) {
    throw new Error('Exchange rate to PHP must be greater than zero.')
  }
  if (!input.receivedDate) throw new Error('Choose the date you received this income.')
  return {
    income_source_id: input.incomeSourceId || null,
    amount: input.amount,
    currency: validateCurrency(input.currency),
    exchange_rate_to_php: input.exchangeRateToPhp,
    received_date: input.receivedDate,
    description: input.description.trim() || null,
    reference_number: input.referenceNumber.trim() || null,
  }
}

export async function getIncomeOverview(selectedMonth: string): Promise<IncomeOverview> {
  const userId = await requireUserId()
  const selected = firstOfMonth(selectedMonth)
  const chartStart = new Date(selected.getFullYear(), selected.getMonth() - 5, 1)
  const nextMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 1)
  const fromDate = toIsoDate(chartStart)
  const toDate = toIsoDate(nextMonth)

  const [sourceResult, entryResult] = await Promise.all([
    supabase.from('pf_income_sources')
      .select('id, name, source_type, currency, expected_monthly_amount, is_recurring, is_active, notes, created_at')
      .eq('user_id', userId)
      .order('is_active', { ascending: false })
      .order('name', { ascending: true }),
    supabase.from('pf_income_entries')
      .select('id, income_source_id, amount, currency, exchange_rate_to_php, amount_php, received_date, description, reference_number, created_at, pf_income_sources(id, name, source_type, currency)')
      .eq('user_id', userId)
      .gte('received_date', fromDate)
      .lt('received_date', toDate)
      .order('received_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ])

  if (sourceResult.error) throw sourceResult.error
  if (entryResult.error) throw entryResult.error

  const sources: IncomeSource[] = (sourceResult.data ?? []).map(row => ({
    ...row,
    source_type: row.source_type as IncomeSourceType,
    expected_monthly_amount: toAmount(row.expected_monthly_amount),
  }))
  const entries: IncomeEntry[] = (entryResult.data ?? []).map(row => {
    const source = relation(row.pf_income_sources)
    return {
      ...row,
      amount: toAmount(row.amount),
      exchange_rate_to_php: toAmount(row.exchange_rate_to_php),
      amount_php: row.amount_php === null ? null : toAmount(row.amount_php),
      source: source ? {
        id: source.id,
        name: source.name,
        source_type: source.source_type as IncomeSourceType,
        currency: source.currency,
      } : null,
    }
  })

  const monthEntries = entries.filter(entry => monthOf(entry.received_date) === selectedMonth)
  const monthlyMap = new Map<string, MonthlyIncomePoint>()
  for (let index = 0; index < 6; index += 1) {
    const date = new Date(chartStart.getFullYear(), chartStart.getMonth() + index, 1)
    const key = toIsoDate(date).slice(0, 7)
    monthlyMap.set(key, {
      month: new Intl.DateTimeFormat('en-PH', { month: 'short' }).format(date),
      monthKey: key,
      total: 0,
    })
  }
  for (const entry of entries) {
    const point = monthlyMap.get(monthOf(entry.received_date))
    if (point) point.total += toAmount(entry.amount_php)
  }

  const sourceMap = new Map<string, IncomeSourceSummary>()
  for (const entry of monthEntries) {
    const key = entry.income_source_id ?? 'unassigned'
    const current = sourceMap.get(key)
    if (current) {
      current.totalPhp += toAmount(entry.amount_php)
      current.transactions += 1
    } else {
      sourceMap.set(key, {
        sourceId: entry.income_source_id,
        name: entry.source?.name ?? 'Unassigned income',
        type: entry.source?.source_type ?? 'other',
        totalPhp: toAmount(entry.amount_php),
        transactions: 1,
      })
    }
  }

  const monthTotalPhp = monthEntries.reduce((sum, entry) => sum + toAmount(entry.amount_php), 0)
  return {
    entries,
    sources,
    monthlyTrend: [...monthlyMap.values()],
    sourceSummary: [...sourceMap.values()].sort((a, b) => b.totalPhp - a.totalPhp),
    monthTotalPhp,
    transactionCount: monthEntries.length,
    activeSourceCount: sources.filter(source => source.is_active).length,
    averageEntryPhp: monthEntries.length ? monthTotalPhp / monthEntries.length : 0,
  }
}

export async function createIncomeEntry(input: IncomeEntryInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_income_entries').insert({
    user_id: userId,
    ...validateEntry(input),
  })
  if (error) throw error
}

export async function updateIncomeEntry(id: string, input: IncomeEntryInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_income_entries')
    .update(validateEntry(input))
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function deleteIncomeEntry(id: string): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_income_entries')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}

export async function createIncomeSource(input: IncomeSourceInput): Promise<void> {
  const userId = await requireUserId()
  const name = input.name.trim()
  if (!name) throw new Error('Enter a name for this income source.')
  if (!Number.isFinite(input.expectedMonthlyAmount) || input.expectedMonthlyAmount < 0) {
    throw new Error('Expected monthly income cannot be negative.')
  }
  const { error } = await supabase.from('pf_income_sources').insert({
    user_id: userId,
    name,
    source_type: input.sourceType,
    currency: validateCurrency(input.currency),
    expected_monthly_amount: input.expectedMonthlyAmount,
    is_recurring: input.isRecurring,
    is_active: true,
    notes: input.notes.trim() || null,
  })
  if (error) throw error
}

export async function updateIncomeSource(id: string, input: IncomeSourceInput): Promise<void> {
  const userId = await requireUserId()
  const name = input.name.trim()
  if (!name) throw new Error('Enter a name for this income source.')
  if (!Number.isFinite(input.expectedMonthlyAmount) || input.expectedMonthlyAmount < 0) {
    throw new Error('Expected monthly income cannot be negative.')
  }
  const { error } = await supabase.from('pf_income_sources').update({
    name,
    source_type: input.sourceType,
    currency: validateCurrency(input.currency),
    expected_monthly_amount: input.expectedMonthlyAmount,
    is_recurring: input.isRecurring,
    notes: input.notes.trim() || null,
  }).eq('id', id).eq('user_id', userId)
  if (error) throw error
}

export async function setIncomeSourceActive(id: string, isActive: boolean): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_income_sources')
    .update({ is_active: isActive })
    .eq('id', id)
    .eq('user_id', userId)
  if (error) throw error
}
