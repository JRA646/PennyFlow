import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  CalendarDays, Check, CircleUserRound, Clock3, Globe2, KeyRound, LockKeyhole,
  RefreshCw, ShieldCheck, SlidersHorizontal, UserRound, X,
} from 'lucide-react'
import {
  changeAccountPassword, getSettingsOverview, savePreferences, saveProfile,
} from '../services/settingsService'
import type {
  PreferencesInput, SettingsOverview, UserPreferences,
} from '../types/settings.types'
import './SettingsPage.css'

type SettingsTab = 'profile' | 'preferences' | 'security'
const CURRENCIES = ['PHP', 'USD', 'AUD', 'EUR', 'GBP', 'SGD', 'CAD', 'JPY']
const TIMEZONES = [
  { value: 'Asia/Manila', label: 'Manila (UTC+08:00)' },
  { value: 'Asia/Singapore', label: 'Singapore (UTC+08:00)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (UTC+09:00)' },
  { value: 'Australia/Perth', label: 'Perth (UTC+08:00)' },
  { value: 'Australia/Sydney', label: 'Sydney' },
  { value: 'Asia/Dubai', label: 'Dubai' },
  { value: 'Europe/London', label: 'London' },
  { value: 'Europe/Paris', label: 'Paris' },
  { value: 'America/New_York', label: 'New York' },
  { value: 'America/Los_Angeles', label: 'Los Angeles' },
  { value: 'UTC', label: 'UTC' },
]
const DEFAULT_PREFERENCES: PreferencesInput = {
  baseCurrency: 'PHP', timezone: 'Asia/Manila', dateFormat: 'DD MMM YYYY',
}
const inputPreferences = (value: UserPreferences): PreferencesInput => ({
  baseCurrency: value.base_currency,
  timezone: value.timezone,
  dateFormat: value.date_format,
})
const datePreview = (format: string, timezone: string) => {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone, day: '2-digit', month: format === 'YYYY-MM-DD' ? '2-digit' : 'short', year: 'numeric',
  }).formatToParts(now)
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]))
  if (format === 'MMM DD, YYYY') return values.month + ' ' + values.day + ', ' + values.year
  if (format === 'YYYY-MM-DD') return values.year + '-' + values.month.padStart(2, '0') + '-' + values.day
  return values.day + ' ' + values.month + ' ' + values.year
}
const timePreview = (timezone: string) => new Intl.DateTimeFormat('en-PH', {
  timeZone: timezone, hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
}).format(new Date())

function SettingsCard({ title, description, icon, children }: {
  title: string; description: string; icon: ReactNode; children: ReactNode
}) {
  return <section className="settings-card panel">
    <div className="settings-card-heading"><span>{icon}</span><div><h2>{title}</h2><p>{description}</p></div></div>
    {children}
  </section>
}
function Feedback({ message, kind = 'success' }: { message: string; kind?: 'success' | 'error' }) {
  if (!message) return null
  return <p className={'settings-feedback settings-feedback-' + kind} role={kind === 'error' ? 'alert' : 'status'}>
    {kind === 'success' ? <Check size={14}/> : <X size={14}/>} {message}
  </p>
}

export function SettingsPage() {
  const [tab, setTab] = useState<SettingsTab>('profile')
  const [overview, setOverview] = useState<SettingsOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [profileName, setProfileName] = useState('')
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [preferences, setPreferences] = useState<PreferencesInput>(DEFAULT_PREFERENCES)
  const [preferencesSaving, setPreferencesSaving] = useState(false)
  const [preferencesMessage, setPreferencesMessage] = useState('')
  const [preferencesError, setPreferencesError] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const result = await getSettingsOverview()
      setOverview(result)
      setProfileName(result.profile.display_name ?? '')
      setPreferences(inputPreferences(result.preferences))
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : 'Unable to load account settings.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])

  const timezoneOptions = useMemo(() => TIMEZONES.some(zone => zone.value === preferences.timezone)
    ? TIMEZONES
    : [{ value: preferences.timezone, label: preferences.timezone }, ...TIMEZONES], [preferences.timezone])
  const previewDate = useMemo(() => {
    try { return datePreview(preferences.dateFormat, preferences.timezone) }
    catch { return 'Choose a valid time zone' }
  }, [preferences.dateFormat, preferences.timezone])
  const previewTime = useMemo(() => {
    try { return timePreview(preferences.timezone) }
    catch { return '—' }
  }, [preferences.timezone])

  const submitProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setProfileSaving(true); setProfileMessage(''); setProfileError('')
    try {
      await saveProfile({ displayName: profileName })
      setProfileMessage('Profile updated.')
      window.dispatchEvent(new Event('pennyflow:profile-updated'))
      await load()
    } catch (cause) {
      setProfileError(cause instanceof Error ? cause.message : 'Unable to update your profile.')
    } finally { setProfileSaving(false) }
  }

  const submitPreferences = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPreferencesSaving(true); setPreferencesMessage(''); setPreferencesError('')
    try {
      await savePreferences(preferences)
      setPreferencesMessage('Preferences saved to your account.')
      await load()
    } catch (cause) {
      setPreferencesError(cause instanceof Error ? cause.message : 'Unable to save preferences.')
    } finally { setPreferencesSaving(false) }
  }

  const submitPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPasswordMessage(''); setPasswordError('')
    if (password !== confirmPassword) {
      setPasswordError('The new password and confirmation do not match.')
      return
    }
    setPasswordSaving(true)
    try {
      await changeAccountPassword(password)
      setPassword(''); setConfirmPassword('')
      setPasswordMessage('Password updated successfully.')
    } catch (cause) {
      setPasswordError(cause instanceof Error ? cause.message : 'Unable to update your password.')
    } finally { setPasswordSaving(false) }
  }

  const tabs: { key: SettingsTab; label: string; hint: string; icon: ReactNode }[] = [
    { key: 'profile', label: 'Profile', hint: 'Your account details', icon: <UserRound size={16}/> },
    { key: 'preferences', label: 'Preferences', hint: 'Currency and regional settings', icon: <SlidersHorizontal size={16}/> },
    { key: 'security', label: 'Security', hint: 'Password and sign-in', icon: <ShieldCheck size={16}/> },
  ]

  return <div className="page-content settings-page">
    <div className="page-heading settings-heading">
      <div><p className="eyebrow">ACCOUNT</p><h1>Settings</h1><p className="page-description">Manage your PennyFlow profile, regional preferences, and account security.</p></div>
      <button className="button button-secondary" onClick={() => void load()} disabled={loading}><RefreshCw size={14} className={loading ? 'spin' : ''}/> Refresh</button>
    </div>
    {loadError && <div className="alert alert-error"><span>{loadError}</span><button onClick={() => void load()}>Try again</button></div>}
    {loading && !overview ? <div className="settings-loading panel"><RefreshCw size={18} className="spin"/> Loading account settings...</div> : <>
      <div className="settings-layout">
        <nav className="settings-nav panel" aria-label="Settings sections">
          <p className="settings-nav-label">ACCOUNT SETTINGS</p>
          {tabs.map(item => <button key={item.key} className={tab === item.key ? 'active' : ''} onClick={() => setTab(item.key)}>
            <span className="settings-nav-icon">{item.icon}</span><span><strong>{item.label}</strong><small>{item.hint}</small></span>
          </button>)}
          <div className="settings-nav-foot"><LockKeyhole size={14}/><span>Your account data is protected by Supabase authentication and row-level security.</span></div>
        </nav>

        <div className="settings-content">
          {tab === 'profile' && <SettingsCard title="Profile information" description="The name shown in your PennyFlow workspace." icon={<CircleUserRound size={18}/>}>
            <form className="settings-form" onSubmit={submitProfile}>
              <div className="settings-profile-preview"><span>{(profileName.trim() || overview?.email || 'PF').slice(0, 2).toUpperCase()}</span><div><strong>{profileName.trim() || 'Personal account'}</strong><small>{overview?.email}</small></div></div>
              <label>Display name<input value={profileName} onChange={event => setProfileName(event.target.value)} placeholder="Your name" maxLength={80} required/></label>
              <label>Email address<input value={overview?.email ?? ''} readOnly disabled/><small className="settings-help">Email is managed by Supabase Auth and cannot be changed from this profile form.</small></label>
              {overview?.createdAt && <div className="settings-meta"><span>Account created</span><strong>{new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(new Date(overview.createdAt))}</strong></div>}
              <Feedback message={profileError} kind="error"/><Feedback message={profileMessage}/>
              <div className="settings-form-actions"><button className="button button-primary" disabled={profileSaving || !profileName.trim()}>{profileSaving ? 'Saving...' : 'Save profile'}</button></div>
            </form>
          </SettingsCard>}

          {tab === 'preferences' && <SettingsCard title="Regional preferences" description="Choose the defaults used for your account and future finance workflows." icon={<Globe2 size={18}/>}>
            <form className="settings-form" onSubmit={submitPreferences}>
              <div className="settings-form-grid">
                <label>Preferred base currency<select value={preferences.baseCurrency} onChange={event => setPreferences(value => ({ ...value, baseCurrency: event.target.value }))}>{CURRENCIES.map(code => <option value={code} key={code}>{code}</option>)}</select><small className="settings-help">This saves your preferred currency. Existing historical records and PHP-equivalent report totals are not converted or rewritten.</small></label>
                <label>Time zone<select value={preferences.timezone} onChange={event => setPreferences(value => ({ ...value, timezone: event.target.value }))}>{timezoneOptions.map(zone => <option value={zone.value} key={zone.value}>{zone.label}</option>)}</select></label>
                <label>Date format<select value={preferences.dateFormat} onChange={event => setPreferences(value => ({ ...value, dateFormat: event.target.value }))}><option value="DD MMM YYYY">24 Dec 2026</option><option value="MMM DD, YYYY">Dec 24, 2026</option><option value="YYYY-MM-DD">2026-12-24</option></select></label>
              </div>
              <div className="settings-preview"><div><span><CalendarDays size={15}/> Date preview</span><strong>{previewDate}</strong></div><div><span><Clock3 size={15}/> Local time preview</span><strong>{previewTime}</strong></div></div>
              <p className="settings-note">These preferences are stored on your account. The current finance modules keep their established PHP conversion and date display rules; changing these values does not alter historical transactions.</p>
              <Feedback message={preferencesError} kind="error"/><Feedback message={preferencesMessage}/>
              <div className="settings-form-actions"><button className="button button-primary" disabled={preferencesSaving}>{preferencesSaving ? 'Saving...' : 'Save preferences'}</button></div>
            </form>
          </SettingsCard>}

          {tab === 'security' && <SettingsCard title="Password and sign-in" description="Change the password used to sign in to PennyFlow." icon={<KeyRound size={18}/>}>
            <form className="settings-form" onSubmit={submitPassword}>
              <div className="settings-security-callout"><span><ShieldCheck size={17}/></span><div><strong>Keep your account secure</strong><p>Use a unique password that you do not reuse on other websites.</p></div></div>
              <label>New password<div className="settings-password-field"><input type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" placeholder="At least 8 characters" required/><button type="button" onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Hide' : 'Show'}</button></div><small className="settings-help">Use 8–72 characters.</small></label>
              <label>Confirm new password<input type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} minLength={8} maxLength={72} autoComplete="new-password" placeholder="Enter the new password again" required/></label>
              <Feedback message={passwordError} kind="error"/><Feedback message={passwordMessage}/>
              <div className="settings-form-actions"><button className="button button-primary" disabled={passwordSaving || !password || !confirmPassword}>{passwordSaving ? 'Updating...' : 'Update password'}</button></div>
            </form>
          </SettingsCard>}
        </div>
      </div>
    </>}
  </div>
}
