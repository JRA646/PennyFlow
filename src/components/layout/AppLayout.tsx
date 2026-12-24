import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
export function AppLayout() {
 const [collapsed,setCollapsed]=useState(false)
 const [mobileOpen,setMobileOpen]=useState(false)
 return <div className="app-shell"><Sidebar collapsed={collapsed} onToggle={()=>setCollapsed(v=>!v)} mobileOpen={mobileOpen} onNavigate={()=>setMobileOpen(false)}/><div className={`main-shell ${collapsed?'main-shell-expanded':''}`}><Header onMenuClick={()=>setMobileOpen(true)}/><main className="main-content"><Outlet/></main></div></div>
}
