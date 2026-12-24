export interface AccountProfile {
  id: string
  display_name: string | null
  avatar_url: string | null
}
export interface UserPreferences {
  base_currency: string
  timezone: string
  date_format: string
}
export interface SettingsOverview {
  profile: AccountProfile
  preferences: UserPreferences
  email: string
  createdAt: string | null
}
export interface ProfileInput {
  displayName: string
}
export interface PreferencesInput {
  baseCurrency: string
  timezone: string
  dateFormat: string
}
