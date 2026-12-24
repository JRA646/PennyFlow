import { supabase } from '../../../lib/supabase'
import type {
  TimesheetCurrencyTotal, TimesheetEntry, TimesheetEntryInput, TimesheetJob,
  TimesheetJobInput, TimesheetOverview, TimesheetStatus, TimesheetTrendPoint,
} from '../types/timesheet.types'

const numeric = (value: number | string | null | undefined) => Number(value ?? 0)
const isoDate = (date: Date) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
].join('-')
const firstOfMonth = (month: string) => new Date(month + '-01T00:00:00')
const monthOf = (date: string) => date.slice(0, 7)

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user.id
}

function validateJob(input: TimesheetJobInput) {
  const name = input.name.trim()
  if (!name) throw new Error('Enter a job or client name.')
  if (!Number.isFinite(input.hourlyRate) || input.hourlyRate < 0) throw new Error('Hourly rate cannot be negative.')
  if (!Number.isFinite(input.exchangeRateToPhp) || input.exchangeRateToPhp <= 0) {
    throw new Error('Exchange rate to PHP must be greater than zero.')
  }
  const currency = input.rateCurrency.trim().toUpperCase()
  if (!/^[A-Z]{3}$/.test(currency)) throw new Error('Currency must be a 3-letter code, such as PHP, USD, or AUD.')
  if (currency === 'PHP' && input.exchangeRateToPhp !== 1) throw new Error('PHP jobs must use an exchange rate of 1.')
  return {
    name,
    hourly_rate: input.hourlyRate,
    rate_currency: currency,
    exchange_rate_to_php: input.exchangeRateToPhp,
    notes: input.notes.trim() || null,
  }
}

function validateEntry(input: TimesheetEntryInput) {
  if (!input.jobId) throw new Error('Select a job before recording time.')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.workDate)) throw new Error('Choose a valid work date.')
  if (!['work', 'leave', 'restday'].includes(input.status)) throw new Error('Choose a valid timesheet status.')
  if (!Number.isInteger(input.hours) || input.hours < 0 || input.hours > 24) throw new Error('Hours must be a whole number from 0 through 24.')
  if (!Number.isInteger(input.minutes) || input.minutes < 0 || input.minutes > 59) throw new Error('Minutes must be a whole number from 0 through 59.')
  const durationMinutes = input.status === 'work' ? input.hours * 60 + input.minutes : 0
  if (durationMinutes > 1440) throw new Error('Daily work duration cannot exceed 24 hours.')
  if (input.status === 'work' && durationMinutes === 0) throw new Error('Enter at least one minute of work.')
  return durationMinutes
}

async function getActiveJob(userId: string, jobId: string) {
  const { data, error } = await supabase.from('pf_timesheet_jobs')
    .select('id, name, hourly_rate, rate_currency, exchange_rate_to_php, is_active, notes, created_at, updated_at')
    .eq('user_id', userId)
    .eq('id', jobId)
    .eq('is_active', true)
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('The selected job is inactive or no longer available. Choose an active job.')
  return data
}

export async function getTimesheetOverview(selectedMonth: string): Promise<TimesheetOverview> {
  const userId = await requireUserId()
  if (!/^\d{4}-\d{2}$/.test(selectedMonth)) throw new Error('Choose a valid month.')
  const selected = firstOfMonth(selectedMonth)
  const chartStart = new Date(selected.getFullYear(), selected.getMonth() - 5, 1)
  const nextMonth = new Date(selected.getFullYear(), selected.getMonth() + 1, 1)
  const [from, to] = [isoDate(chartStart), isoDate(nextMonth)]

  const [jobsResult, entriesResult] = await Promise.all([
    supabase.from('pf_timesheet_jobs')
      .select('id, name, hourly_rate, rate_currency, exchange_rate_to_php, is_active, notes, created_at, updated_at')
      .eq('user_id', userId)
      .order('is_active', { ascending: false })
      .order('name', { ascending: true }),
    supabase.from('pf_timesheet_entries')
      .select('id, job_id, work_date, status, duration_minutes, hourly_rate, rate_currency, exchange_rate_to_php, earnings_native, earnings_php, notes, created_at, updated_at')
      .eq('user_id', userId)
      .gte('work_date', from)
      .lt('work_date', to)
      .order('work_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(5000),
  ])
  if (jobsResult.error) throw jobsResult.error
  if (entriesResult.error) throw entriesResult.error

  const jobs: TimesheetJob[] = (jobsResult.data ?? []).map(row => ({
    ...row,
    hourly_rate: numeric(row.hourly_rate),
    exchange_rate_to_php: numeric(row.exchange_rate_to_php),
  }))
  const jobsById = new Map(jobs.map(job => [job.id, job]))
  const entries: TimesheetEntry[] = (entriesResult.data ?? []).map(row => ({
    ...row,
    status: row.status as TimesheetStatus,
    job_name: row.job_id ? jobsById.get(row.job_id)?.name ?? 'Inactive job' : 'Unassigned legacy entry',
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
    jobs,
    monthlyTrend,
    nativeEarningsByCurrency,
    monthHours: selectedEntries.reduce((sum, row) => sum + row.duration_minutes, 0) / 60,
    monthEarningsPhp: selectedEntries.reduce((sum, row) => sum + numeric(row.earnings_php), 0),
    workDays: new Set(selectedEntries.filter(row => row.status === 'work').map(row => row.work_date)).size,
    leaveDays: new Set(selectedEntries.filter(row => row.status === 'leave').map(row => row.work_date)).size,
    restDays: new Set(selectedEntries.filter(row => row.status === 'restday').map(row => row.work_date)).size,
    activeJobCount: jobs.filter(job => job.is_active).length,
  }
}

export async function createTimesheetJob(input: TimesheetJobInput): Promise<void> {
  const userId = await requireUserId()
  const { error } = await supabase.from('pf_timesheet_jobs').insert({
    user_id: userId,
    ...validateJob(input),
  })
  if (error?.code === '23505') throw new Error('A job with this name already exists.')
  if (error) throw error
}

export async function updateTimesheetJob(id: string, input: TimesheetJobInput): Promise<void> {
  const userId = await requireUserId()
  const { data, error } = await supabase.from('pf_timesheet_jobs')
    .update(validateJob(input))
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()
  if (error?.code === '23505') throw new Error('A job with this name already exists.')
  if (error) throw error
  if (!data) throw new Error('Job not found or you do not have access to it.')
}

export async function setTimesheetJobActive(id: string, isActive: boolean): Promise<void> {
  const userId = await requireUserId()
  const { data, error } = await supabase.from('pf_timesheet_jobs')
    .update({ is_active: isActive })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('Job not found or you do not have access to it.')
}

async function getJobRateSnapshot(userId: string, jobId: string) {
  const job = await getActiveJob(userId, jobId)
  return {
    hourly_rate: numeric(job.hourly_rate),
    rate_currency: job.rate_currency,
    exchange_rate_to_php: numeric(job.exchange_rate_to_php),
  }
}

export async function createTimesheetEntry(input: TimesheetEntryInput): Promise<void> {
  const userId = await requireUserId()
  const durationMinutes = validateEntry(input)
  const rate = await getJobRateSnapshot(userId, input.jobId)
  const { error } = await supabase.from('pf_timesheet_entries').insert({
    user_id: userId,
    job_id: input.jobId,
    work_date: input.workDate,
    status: input.status,
    duration_minutes: durationMinutes,
    ...rate,
    notes: input.notes.trim() || null,
  })
  if (error?.code === '23505') throw new Error('This job already has an entry for that date. Edit the existing entry instead.')
  if (error?.code === '23503') throw new Error('The selected job is no longer available. Refresh and choose an active job.')
  if (error) throw error
}

export async function updateTimesheetEntry(id: string, input: TimesheetEntryInput): Promise<void> {
  const userId = await requireUserId()
  const durationMinutes = validateEntry(input)
  const { data: existing, error: existingError } = await supabase.from('pf_timesheet_entries')
    .select('id, job_id, hourly_rate, rate_currency, exchange_rate_to_php')
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle()
  if (existingError) throw existingError
  if (!existing) throw new Error('Timesheet entry not found or you do not have access to it.')

  const rate = existing.job_id === input.jobId
    ? {
        hourly_rate: numeric(existing.hourly_rate),
        rate_currency: existing.rate_currency,
        exchange_rate_to_php: numeric(existing.exchange_rate_to_php),
      }
    : await getJobRateSnapshot(userId, input.jobId)

  const { data, error } = await supabase.from('pf_timesheet_entries')
    .update({
      job_id: input.jobId,
      work_date: input.workDate,
      status: input.status,
      duration_minutes: durationMinutes,
      ...rate,
      notes: input.notes.trim() || null,
    })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()
  if (error?.code === '23505') throw new Error('This job already has an entry for that date. Choose a different date or job.')
  if (error?.code === '23503') throw new Error('The selected job is no longer available. Refresh and choose an active job.')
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
