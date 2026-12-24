import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export interface LayoutContext {
  selectedMonth: string
  setSelectedMonth: (month: string) => void
}
const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}
export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  return <div className="app-shell">
    <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(value => !value)} mobileOpen={mobileOpen} onNavigate={() => setMobileOpen(false)}/>
    <div className={`main-shell ${collapsed ? 'main-shell-expanded' : ''}`}>
      <Header selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} onMenuClick={() => setMobileOpen(true)}/>
      <main className="main-content"><Outlet context={{ selectedMonth, setSelectedMonth } satisfies LayoutContext}/></main>
    </div>
  </div>
}
