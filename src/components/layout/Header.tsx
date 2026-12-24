import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, ChevronDown, Command, Menu, LogOut, Search, Settings2, UserRound, CircleHelp, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface HeaderProps { selectedMonth: string; onMonthChange: (month: string) => void; onMenuClick: () => void }
interface DebtReminder { id: string; title: string; dueDate: string | null; remaining: number; status: string | null }
const navigation = [
  { label: 'Dashboard', description: 'Your financial overview', path: '/', keywords: 'overview home' },
  { label: 'Income', description: 'Sources and received income', path: '/income', keywords: 'salary earnings' },
  { label: 'Expenses & Budget', description: 'Spending and budget planning', path: '/expenses', keywords: 'transactions spending categories' },
  { label: 'Debt Center', description: 'Balances and repayment progress', path: '/debts', keywords: 'loans liabilities payments' },
  { label: 'Timesheet', description: 'Hours and estimated pay', path: '/timesheet', keywords: 'work hours salary' },
  { label: 'Savings Goals', description: 'Track savings targets', path: '/savings', keywords: 'goals contributions' },
  { label: 'Reports', description: 'Financial reports and trends', path: '/reports', keywords: 'analytics charts' },
  { label: 'Settings', description: 'Profile and preferences', path: '/settings', keywords: 'account preferences' },
]
const currency = (value: number) => new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP', maximumFractionDigits: 0 }).format(value)
const shortDate = (value: string) => new Intl.DateTimeFormat('en-PH', { day: 'numeric', month: 'short' }).format(new Date(`${value}T00:00:00`))

export function Header({ selectedMonth, onMonthChange, onMenuClick }: HeaderProps) {
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profile, setProfile] = useState({ name: 'Personal account', email: '', avatar: '' })
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState('')
  const [reminders, setReminders] = useState<DebtReminder[]>([])
  const [remindersLoading, setRemindersLoading] = useState(true)

  useEffect(() => {
    let active = true
    const loadProfile = async () => {
      const { data } = await supabase.auth.getUser()
      if (!active || !data.user) return
      const user = data.user
      const { data: row } = await supabase.from('pf_profiles').select('display_name, avatar_url').eq('id', user.id).maybeSingle()
      if (!active) return
      setProfile({
        name: row?.display_name || user.user_metadata?.full_name || user.email?.split('@')[0] || 'Personal account',
        email: user.email ?? '',
        avatar: row?.avatar_url ?? '',
      })
    }
    const handleProfileUpdated = () => { void loadProfile() }
    void loadProfile()
    window.addEventListener('pennyflow:profile-updated', handleProfileUpdated)
    return () => {
      active = false
      window.removeEventListener('pennyflow:profile-updated', handleProfileUpdated)
    }
  }, [])

  useEffect(() => {
    let active = true
    const loadReminders = async () => {
      setRemindersLoading(true)
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) {
        if (active) { setReminders([]); setRemindersLoading(false) }
        return
      }
      const monthStart = `${selectedMonth}-01`
      const { data, error } = await supabase
        .from('pf_vw_debt_monthly_status')
        .select('plan_id, debt_name, creditor_name, due_date, minimum_remaining, payment_status')
        .eq('user_id', auth.user.id)
        .eq('month_start', monthStart)
      if (!active) return
      if (error) setReminders([])
      else setReminders((data ?? []).filter(row => Number(row.minimum_remaining ?? 0) > 0).map(row => ({
        id: row.plan_id ?? row.debt_name ?? crypto.randomUUID(),
        title: row.creditor_name || row.debt_name || 'Debt payment',
        dueDate: row.due_date,
        remaining: Number(row.minimum_remaining ?? 0),
        status: row.payment_status,
      })))
      setRemindersLoading(false)
    }
    void loadReminders()
    return () => { active = false }
  }, [selectedMonth])

  const filteredNavigation = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return navigation.slice(0, 5)
    return navigation.filter(item => `${item.label} ${item.description} ${item.keywords}`.toLowerCase().includes(term))
  }, [search])
  const goTo = (path: string) => {
    navigate(path); setSearchOpen(false); setSearch(''); setProfileOpen(false); setNotificationsOpen(false)
  }
  const signOut = async () => {
    setSigningOut(true); setSignOutError('')
    const { error } = await supabase.auth.signOut()
    setSigningOut(false); setProfileOpen(false)
    if (error) { setSignOutError(error.message); setProfileOpen(true) }
    else navigate('/login', { replace: true })
  }
  const monthLabel = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(`${selectedMonth}-01T00:00:00`))

  return <header className="topbar">
    <div className="topbar-left"><button className="icon-button mobile-menu-button" onClick={onMenuClick} aria-label="Open navigation"><Menu size={19}/></button><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>Overview</strong></div></div>
    <div className="topbar-actions">
      <label className="period-control" title="Change dashboard month"><CalendarDays size={16}/><span>{monthLabel}</span><ChevronDown size={14}/><input aria-label="Select dashboard month" type="month" value={selectedMonth} onChange={event => onMonthChange(event.target.value)}/></label>
      <div className="header-popover-wrap">
        <button className={`icon-button ${searchOpen ? 'icon-button-active' : ''}`} aria-label="Search workspace" onClick={() => { setSearchOpen(v => !v); setNotificationsOpen(false); setProfileOpen(false) }}><Search size={18}/></button>
        {searchOpen && <div className="header-popover search-popover">
          <div className="popover-search-field"><Search size={16}/><input autoFocus value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') setSearchOpen(false); if (e.key === 'Enter' && filteredNavigation[0]) goTo(filteredNavigation[0].path) }} placeholder="Search pages and modules..."/><kbd>ESC</kbd><button onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={15}/></button></div>
          <p className="popover-label">{search ? 'SEARCH RESULTS' : 'QUICK NAVIGATION'}</p>
          <div className="search-results">{filteredNavigation.length ? filteredNavigation.map(item => <button key={item.path} className="search-result" onClick={() => goTo(item.path)}><span className="search-result-icon"><Command size={15}/></span><span><strong>{item.label}</strong><small>{item.description}</small></span><span className="result-enter">↵</span></button>) : <p className="popover-empty">No matching pages found.</p>}</div>
          <div className="popover-hint">Search a module, then press Enter to open it</div>
        </div>}
      </div>
      <div className="header-popover-wrap">
        <button className={`icon-button notification-button ${notificationsOpen ? 'icon-button-active' : ''}`} aria-label="Notifications" onClick={() => { setNotificationsOpen(v => !v); setSearchOpen(false); setProfileOpen(false) }}><Bell size={18}/>{reminders.length > 0 && <i/>}</button>
        {notificationsOpen && <div className="header-popover notification-popover">
          <div className="popover-title-row"><div><strong>Payment reminders</strong><small>{monthLabel} · Outstanding planned payments</small></div><span className="notification-count">{reminders.length} due</span></div>
          {remindersLoading ? <div className="notification-empty"><span><Bell size={19}/></span><strong>Checking payment plans...</strong></div> : reminders.length ? <div className="reminder-list">{reminders.map(item => <div className="reminder-item" key={item.id}><span className="reminder-icon"><CalendarDays size={15}/></span><span className="reminder-copy"><strong>{item.title}</strong><small>{item.dueDate ? `Due ${shortDate(item.dueDate)}` : 'Due this month'} · {item.status || 'Pending'}</small></span><b>{currency(item.remaining)}</b></div>)}</div> : <div className="notification-empty"><span><Bell size={19}/></span><strong>You're all caught up</strong><p>No outstanding planned debt payments for this month.</p></div>}
          <button className="popover-footer-action" onClick={() => goTo('/debts')}>Review debt payments <span>→</span></button>
        </div>}
      </div>
      <span className="topbar-divider"/>
      <div className="header-popover-wrap">
        <button className="profile-button" onClick={() => { setProfileOpen(v => !v); setSearchOpen(false); setNotificationsOpen(false) }} aria-expanded={profileOpen}>
          {profile.avatar ? <img className="profile-avatar profile-image" src={profile.avatar} alt=""/> : <span className="profile-avatar">{profile.name.slice(0, 2).toUpperCase()}</span>}
          <span className="profile-name">{profile.name}</span><ChevronDown size={14}/>
        </button>
        {profileOpen && <div className="header-popover profile-popover">
          <div className="profile-popover-header"><span className="profile-avatar">{profile.name.slice(0, 2).toUpperCase()}</span><div><strong>{profile.name}</strong><small>{profile.email || 'PennyFlow account'}</small></div></div>
          <button className="profile-menu-item" onClick={() => goTo('/settings')}><UserRound size={16}/> Profile & preferences</button>
          <button className="profile-menu-item" onClick={() => goTo('/settings')}><Settings2 size={16}/> Account settings</button>
          <button className="profile-menu-item" onClick={() => goTo('/reports')}><CircleHelp size={16}/> Help & reports</button>
          <div className="profile-menu-divider"/>
          {signOutError && <p className="signout-error">{signOutError}</p>}
          <button className="profile-menu-item profile-signout" onClick={() => void signOut()} disabled={signingOut}><LogOut size={16}/>{signingOut ? 'Signing out...' : 'Sign out'}</button>
        </div>}
      </div>
    </div>
  </header>
}
