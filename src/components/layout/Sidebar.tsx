import { NavLink } from 'react-router-dom'
import { ChevronLeft, LogOut, Sparkles, LayoutDashboard, Wallet, ReceiptText, CreditCard, Clock3, PiggyBank, ChartNoAxesCombined, Settings2 } from 'lucide-react'
interface Props { collapsed:boolean; onToggle:()=>void; mobileOpen:boolean; onNavigate:()=>void }
const groups=[
 {label:'WORKSPACE',items:[['Dashboard','/',LayoutDashboard]]},
 {label:'MONEY MANAGEMENT',items:[['Income','/income',Wallet],['Expenses & Budget','/expenses',ReceiptText],['Debt Center','/debts',CreditCard],['Timesheet','/timesheet',Clock3],['Savings Goals','/savings',PiggyBank]]},
 {label:'INSIGHTS',items:[['Reports','/reports',ChartNoAxesCombined]]},
 {label:'PREFERENCES',items:[['Settings','/settings',Settings2]]}
] as const
export function Sidebar({collapsed,onToggle,mobileOpen,onNavigate}:Props) {
 return <>{mobileOpen&&<button className="sidebar-backdrop" aria-label="Close navigation" onClick={onNavigate}/>}<aside className={`sidebar ${collapsed?'sidebar-collapsed':''} ${mobileOpen?'sidebar-mobile-open':''}`}>
  <div className="brand"><div className="brand-mark"><span/></div>{!collapsed&&<div className="brand-copy"><strong>PennyFlow</strong><small>PERSONAL FINANCE</small></div>}<button className="icon-button sidebar-collapse" onClick={onToggle} aria-label="Toggle sidebar"><ChevronLeft size={17}/></button></div>
  <div className="workspace-pill"><div className="workspace-avatar">PF</div>{!collapsed&&<div><strong>Personal workspace</strong><small>Private account</small></div>}</div>
  <nav className="sidebar-nav" aria-label="Main navigation">{groups.map(group=><div className="nav-group" key={group.label}>{!collapsed&&<p className="nav-group-label">{group.label}</p>}{group.items.map(([label,href,Icon])=><NavLink key={href} to={href} end={href==='/'} onClick={onNavigate} title={collapsed?label:undefined} className={({isActive})=>`nav-link ${isActive?'active':''}`}><Icon size={18} strokeWidth={1.9}/>{!collapsed&&<span>{label}</span>}</NavLink>)}</div>)}</nav>
  {!collapsed&&<div className="sidebar-upgrade"><div className="upgrade-icon"><Sparkles size={17}/></div><strong>Build better habits</strong><p>Small steps today create a stronger financial future.</p><span>YOUR MONEY, IN FLOW</span></div>}
  <div className="sidebar-footer"><div className="mini-avatar">PF</div>{!collapsed&&<div className="sidebar-user"><strong>Personal account</strong><small>Manage your finances</small></div>}<button className="icon-button logout-button" disabled title="Sign out"><LogOut size={17}/></button></div>
 </aside></>
}
