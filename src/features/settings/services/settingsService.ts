import { supabase } from '../../../lib/supabase'
import type {
  PreferencesInput, ProfileInput, SettingsOverview, UserPreferences,
} from '../types/settings.types'

const DEFAULT_PREFERENCES: UserPreferences = {
  base_currency: 'PHP',
  timezone: 'Asia/Manila',
  date_format: 'DD MMM YYYY',
}
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY']
const DATE_FORMATS = ['DD MMM YYYY', 'MMM DD, YYYY', 'YYYY-MM-DD']

async function requireUser() {
  const { data, error } = await supabase.auth.getUser()
  if (error) throw error
  if (!data.user) throw new Error('Your session has expired. Please sign in again.')
  return data.user
}

export async function getSettingsOverview(): Promise<SettingsOverview> {
  const user = await requireUser()
  const [profileResult, preferencesResult] = await Promise.all([
    supabase.from('pf_profiles')
      .select('id, display_name, avatar_url')
      .eq('id', user.id)
      .maybeSingle(),
    supabase.from('pf_user_settings')
      .select('base_currency, timezone, date_format')
      .eq('user_id', user.id)
      .maybeSingle(),
  ])
  if (profileResult.error) throw profileResult.error
  if (preferencesResult.error) throw preferencesResult.error
  return {
    profile: profileResult.data ?? { id: user.id, display_name: null, avatar_url: null },
    preferences: { ...DEFAULT_PREFERENCES, ...(preferencesResult.data ?? {}) },
    email: user.email ?? '',
    createdAt: user.created_at ?? null,
  }
}

export async function saveProfile(input: ProfileInput): Promise<void> {
  const user = await requireUser()
  const displayName = input.displayName.trim()
  if (!displayName) throw new Error('Enter a display name.')
  if (displayName.length > 80) throw new Error('Display name must be 80 characters or fewer.')

  const { error } = await supabase.from('pf_profiles').upsert({
    id: user.id,
    display_name: displayName,
  }, { onConflict: 'id' })
  if (error) throw error
}

export async function savePreferences(input: PreferencesInput): Promise<void> {
  const user = await requireUser()
  const baseCurrency = input.baseCurrency.trim().toUpperCase()
  if (!CURRENCIES.includes(baseCurrency)) throw new Error('Choose a supported base currency.')
  if (!input.timezone.trim()) throw new Error('Choose a time zone.')
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: input.timezone }).format(new Date())
  } catch {
    throw new Error('Choose a valid IANA time zone.')
  }
  if (!DATE_FORMATS.includes(input.dateFormat)) throw new Error('Choose a supported date format.')

  const { error } = await supabase.from('pf_user_settings').upsert({
    user_id: user.id,
    base_currency: baseCurrency,
    timezone: input.timezone,
    date_format: input.dateFormat,
  }, { onConflict: 'user_id' })
  if (error) throw error
}

export async function changeAccountPassword(password: string): Promise<void> {
  await requireUser()
  if (password.length < 8) throw new Error('Use a password with at least 8 characters.')
  if (password.length > 72) throw new Error('Password must be 72 characters or fewer.')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}
