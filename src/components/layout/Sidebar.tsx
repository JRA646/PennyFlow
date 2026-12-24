import { NavLink } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CircleHelp, Compass, CreditCard, LayoutDashboard, PiggyBank, ReceiptText, Settings2, Sparkles, Wallet, Clock3, BarChart3 } from 'lucide-react'

interface Props { collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onNavigate: () => void; onStartGuide: () => void }
const groups = [
  { label: 'WORKSPACE', items: [{ label: 'Dashboard', path: '/', Icon: LayoutDashboard, hint: 'Overview' }] },
  { label: 'MONEY MANAGEMENT', items: [
    { label: 'Income', path: '/income', Icon: Wallet, hint: 'Sources and earnings' },
    { label: 'Expenses & Budget', path: '/expenses', Icon: ReceiptText, hint: 'Spending and plans' },
    { label: 'Debt Center', path: '/debts', Icon: CreditCard, hint: 'Balances and repayments' },
    { label: 'Timesheet', path: '/timesheet', Icon: Clock3, hint: 'Hours and pay' },
    { label: 'Savings Goals', path: '/savings', Icon: PiggyBank, hint: 'Goals and progress' },
  ] },
  { label: 'INSIGHTS', items: [{ label: 'Reports', path: '/reports', Icon: BarChart3, hint: 'Trends and analytics' }] },
  { label: 'PREFERENCES', items: [{ label: 'Settings', path: '/settings', Icon: Settings2, hint: 'Profile and preferences' }] },
]
export function Sidebar({ collapsed, onToggle, mobileOpen, onNavigate, onStartGuide }: Props) {
  return <>
    {mobileOpen && <button className="sidebar-backdrop" aria-label="Close navigation" onClick={onNavigate}/>}
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${mobileOpen ? 'sidebar-mobile-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><span/></div>{!collapsed && <div className="brand-copy"><strong>PennyFlow</strong><small>PERSONAL FINANCE</small></div>}<button className="icon-button sidebar-collapse" onClick={onToggle} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{collapsed ? <ChevronRight size={17}/> : <ChevronLeft size={17}/>}</button></div>
      <div className="workspace-pill"><div className="workspace-avatar">PF</div>{!collapsed && <div className="workspace-copy"><strong>Personal workspace</strong><small>Private account</small></div>}</div>
      <nav className="sidebar-nav" aria-label="Main navigation">{groups.map(group => <div className="nav-group" key={group.label}>{!collapsed && <p className="nav-group-label">{group.label}</p>}{group.items.map(({ label, path, Icon, hint }) => <NavLink key={path} to={path} end={path === '/'} onClick={onNavigate} title={collapsed ? label : hint} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><span className="nav-icon"><Icon size={18} strokeWidth={1.9}/></span>{!collapsed && <><span className="nav-link-label">{label}</span><span className="nav-link-hint">{hint}</span></>}</NavLink>)}</div>)}</nav>
      {!collapsed && <div className="sidebar-help-card"><div className="help-card-top"><span><Sparkles size={15}/></span><small>GETTING STARTED</small></div><strong>Explore PennyFlow</strong><p>Get familiar with your money tools, reports, and account preferences.</p><button type="button" className="sidebar-tour-link" onClick={onStartGuide}><span className="sidebar-tour-icon"><Compass size={15}/></span><span className="sidebar-tour-copy"><strong>Start guided tour</strong><small>24 steps · About 4 minutes</small></span><ChevronRight size={14}/></button><NavLink to="/reports" onClick={onNavigate}><BarChart3 size={13}/> Explore insights <ChevronRight size={13}/></NavLink></div>}
      <div className="sidebar-footer"><div className="mini-avatar">PF</div>{!collapsed && <div className="sidebar-user"><strong>Personal account</strong><small>Manage your finances</small></div>}<NavLink to="/reports" className="icon-button sidebar-help-button" title="Help and support" aria-label="Help and support" onClick={onNavigate}><CircleHelp size={17}/></NavLink></div>
    </aside>
  </>
}
