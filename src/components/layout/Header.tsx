import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, ChevronDown, Command, LogOut, Search, Settings2, UserRound, CircleHelp, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'

interface HeaderProps { selectedMonth: string; onMonthChange: (month: string) => void; onMenuClick: () => void }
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
export function Header({ selectedMonth, onMonthChange, onMenuClick }: HeaderProps) {
  const navigate = useNavigate()
  const [searchOpen, setSearchOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profile, setProfile] = useState({ name: 'Personal account', email: '', avatar: '' })
  const [signingOut, setSigningOut] = useState(false)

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
    void loadProfile()
    return () => { active = false }
  }, [])

  const filteredNavigation = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return navigation.slice(0, 5)
    return navigation.filter(item => `${item.label} ${item.description} ${item.keywords}`.toLowerCase().includes(term))
  }, [search])
  const goTo = (path: string) => {
    navigate(path); setSearchOpen(false); setSearch(''); setProfileOpen(false); setNotificationsOpen(false)
  }
  const signOut = async () => {
    setSigningOut(true)
    const { error } = await supabase.auth.signOut()
    setSigningOut(false)
    setProfileOpen(false)
    if (!error) navigate('/login', { replace: true })
  }
  const monthLabel = new Intl.DateTimeFormat('en-PH', { month: 'long', year: 'numeric' }).format(new Date(`${selectedMonth}-01T00:00:00`))

  return <header className="topbar">
    <div className="topbar-left"><button className="icon-button mobile-menu-button" onClick={onMenuClick} aria-label="Open navigation"><Command size={19}/></button><div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-divider">/</span><strong>Overview</strong></div></div>
    <div className="topbar-actions">
      <label className="period-control" title="Change dashboard month"><CalendarDays size={16}/><span>{monthLabel}</span><ChevronDown size={14}/><input aria-label="Select dashboard month" type="month" value={selectedMonth} onChange={event => onMonthChange(event.target.value)}/></label>
      <div className="header-popover-wrap">
        <button className={`icon-button ${searchOpen ? 'icon-button-active' : ''}`} aria-label="Search workspace" onClick={() => { setSearchOpen(v => !v); setNotificationsOpen(false); setProfileOpen(false) }}><Search size={18}/></button>
        {searchOpen && <div className="header-popover search-popover">
          <div className="popover-search-field"><Search size={16}/><input autoFocus value={search} onChange={e => setSearch(e.target.value)} placeholder="Search pages and modules..."/><kbd>ESC</kbd><button onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={15}/></button></div>
          <p className="popover-label">{search ? 'SEARCH RESULTS' : 'QUICK NAVIGATION'}</p>
          <div className="search-results">{filteredNavigation.length ? filteredNavigation.map(item => <button key={item.path} className="search-result" onClick={() => goTo(item.path)}><span className="search-result-icon"><Command size={15}/></span><span><strong>{item.label}</strong><small>{item.description}</small></span><span className="result-enter">↵</span></button>) : <p className="popover-empty">No matching pages found.</p>}</div>
          <div className="popover-hint">Navigate to a module in PennyFlow</div>
        </div>}
      </div>
      <div className="header-popover-wrap">
        <button className={`icon-button notification-button ${notificationsOpen ? 'icon-button-active' : ''}`} aria-label="Notifications" onClick={() => { setNotificationsOpen(v => !v); setSearchOpen(false); setProfileOpen(false) }}><Bell size={18}/><i/></button>
        {notificationsOpen && <div className="header-popover notification-popover">
          <div className="popover-title-row"><div><strong>Notifications</strong><small>Your finance reminders</small></div><span className="notification-count">0 new</span></div>
          <div className="notification-empty"><span><Bell size={19}/></span><strong>You're all caught up</strong><p>Payment reminders and account alerts will appear here.</p></div>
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
          <button className="profile-menu-item profile-signout" onClick={() => void signOut()} disabled={signingOut}><LogOut size={16}/>{signingOut ? 'Signing out...' : 'Sign out'}</button>
        </div>}
      </div>
    </div>
  </header>
}
