import { supabase } from '../../../lib/supabase'
import type {
  TimesheetCurrencyTotal, TimesheetEntry, TimesheetEntryInput, TimesheetOverview,
  TimesheetStatus, TimesheetTrendPoint,
} from '../types/timesheet.types'

const numeric = (value: number | string | null | undefined) => Number(value ?? 0)
const isoDate = (date: Date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-')
const firstOfMonth = (month: string) => new Date(month + '-01T00:00:00')
const monthOf = (date: string) => date.slice(0, 7)

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user.id
}

function validateEntry(input: TimesheetEntryInput) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.workDate)) throw new Error('Choose a valid work date.')
  if (!['work', 'leave', 'restday'].includes(input.status)) throw new Error('Choose a valid timesheet status.')
  if (!Number.isInteger(input.durationMinutes) || input.durationMinutes < 0 || input.durationMinutes > 1440) {
    throw new Error('Duration must be between zero and 24 hours.')
  }
  if (input.status !== 'work' && input.durationMinutes !== 0) {
    throw new Error('Leave and rest-day entries must have zero work minutes.')
  }
  if (!Number.isFinite(input.hourlyRate) || input.hourlyRate < 0) throw new Error('Hourly rate cannot be negative.')
  if (!Number.isFinite(input.exchangeRateToPhp) || input.exchangeRateToPhp <= 0) {
    throw new Error('Exchange rate to PHP must be greater than zero.')
  }
  const currency = input.rateCurrency.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a 3-letter code, such as PHP or USD.')
  if (currency === 'PHP' && input.exchangeRateToPhp !== 1) {
    throw new Error('PHP entries must use an exchange rate of 1.')
  }
  if (input.status !== 'work' && (input.hourlyRate !== 0 || currency !== 'PHP' || input.exchangeRateToPhp !== 1)) {
    throw new Error('Leave and rest-day entries do not calculate earnings. Their rate must be zero and currency PHP.')
  }
  return {
    work_date: input.workDate,
    status: input.status,
    duration_minutes: input.durationMinutes,
    hourly_rate: input.hourlyRate,
    rate_currency: currency,
    exchange_rate_to_php: input.exchangeRateToPhp,
    notes: input.notes.trim() || null,
  }
}

export async function getTimesheetOverview(selectedMonth: string): Promise<TimesheetOverview> {
  const userId = await requireUserId()
  if (!/^\d{4}-\d{2}$/.test(selectedMonth)) throw new Error('Choose a valid month.')

  const selected = firstOfMonth(selectedMonth)
  const chartStart = new Date(selected.getFullYear(), selected.getMonth() - 5, 1)
  const nextMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 1)
  const [from, to] = [isoDate(chartStart), isoDate(nextMonth)]

  const { data, error } = await supabase.from('pf_timesheet_entries')
    .select('id, work_date, status, duration_minutes, hourly_rate, rate_currency, exchange_rate_to_php, earnings_native, earnings_php, notes, created_at, updated_at')
    .eq('user_id', userId)
    .gte('work_date', from)
    .lt('work_date', to)
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(3000)

  if (error) throw error

  const entries: TimesheetEntry[] = (data ?? []).map(row => ({
    ...row,
    status: row.status as TimesheetStatus,
    duration_minutes: numeric(row.duration_minutes),
    hourly_rate: numeric(row.hourly_rate),
    exchange_rate_to_php: numeric(row.exchange_rate_to_php),
    earnings_native: row.earnings_native === null ? null : numeric(row.earnings_native),
    earnings_php: row.earnings_php === null ? null : numeric(row.earnings_php),
  }))

  const selectedEntries = entries.filter(row => monthOf(row.work_date) === selectedMonth)
  const nativeTotals = new Map<string, number>()
  for (const row of selectedEntries) {
    nativeTotals.set(row.rate_currency, (nativeTotals.get(row.rate_currency) ?? 0) + numeric(row.earnings_native))
  }
  const nativeEarningsByCurrency: TimesheetCurrencyTotal[] = [...nativeTotals.entries()]
    .map(([currency, amount]) => ({ currency, amount }))
    .filter(item => item.amount > 0)
    .sort((a, b) => a.currency.localeCompare(b.currency))

  const monthlyTrend: TimesheetTrendPoint[] = []
  for (let index = 0; index < 6; index += 1) {
    const date = new Date(chartStart.getFullYear(), chartStart.getMonth() + index, 1)
    const key = isoDate(date).slice(0, 7)
    monthlyTrend.push({
      month: new Intl.DateTimeFormat('en-PH', { month: 'short' }).format(date),
      monthKey: key,
      hours: 0,
      earningsPhp: 0,
    })
  }
  const trendMap = new Map(monthlyTrend.map(point => [point.monthKey, point]))
  for (const row of entries) {
    const point = trendMap.get(monthOf(row.work_date))
    if (!point) continue
    point.hours += row.duration_minutes / 60
    point.earningsPhp += numeric(row.earnings_php)
  }

  return {
    entries: selectedEntries,
    monthlyTrend,
    nativeEarningsByCurrency,
    monthHours: selectedEntries.reduce((sum, row) => sum + row.duration_minutes, 0) / 60,
    monthEarningsPhp: selectedEntries.reduce((sum, row) => sum + numeric(row.earnings_php), 0),
    workDays: selectedEntries.filter(row => row.status === 'work').length,
    leaveDays: selectedEntries.filter(row => row.status === 'leave').length,
    restDays: selectedEntries.filter(row => row.status === 'restday').length,
  }
}

export async function createTimesheetEntry(input: TimesheetEntryInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_timesheet_entries').insert({
    user_id: userId,
    ...validateEntry(input),
  })
  if (error?.code === '23505') {
    throw new Error('A timesheet entry already exists for this date. Edit the existing entry instead.')
  }
  if (error) throw error
}

export async function updateTimesheetEntry(id: string, input: TimesheetEntryInput): Promise<void> {
  const userId = await requireUserId()
  const { data, error } = await supabase.from('pf_timesheet_entries')
    .update(validateEntry(input))
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()
  if (error?.code === '23505') {
    throw new Error('Another timesheet entry already exists for this date. Choose a different date.')
  }
  if (error) throw error
  if (!data) throw new Error('Timesheet entry not found or you do not have access to it.')
}

export async function deleteTimesheetEntry(id: string): Promise<void> {
  const userId = await requireUserId()
  const { data, error } = await supabase.from('pf_timesheet_entries')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Timesheet entry not found or you do not have access to it.')
}
