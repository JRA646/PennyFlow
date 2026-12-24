import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { Header } from './Header'
import { Sidebar } from './Sidebar'
import { GuidedTour } from '../onboarding/GuidedTour'

export interface LayoutContext {
  selectedMonth: string
  setSelectedMonth: (month: string) => void
}
const currentMonth = () => {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}
const ONBOARDING_STORAGE_KEY = 'pennyflow:onboarding:v1'

export function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [guideOpen, setGuideOpen] = useState(false)

  useEffect(() => {
    let hasSeenGuide = false
    try {
      hasSeenGuide = Boolean(window.localStorage.getItem(ONBOARDING_STORAGE_KEY))
    } catch {
      hasSeenGuide = true
    }
    if (hasSeenGuide) return
    const timer = window.setTimeout(() => setGuideOpen(true), 750)
    return () => window.clearTimeout(timer)
  }, [])

  const closeGuide = () => {
    try { window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'seen') } catch { /* Storage may be unavailable. */ }
    setGuideOpen(false)
  }

  return <div className="app-shell">
    <Sidebar
      collapsed={collapsed}
      onToggle={() => setCollapsed(value => !value)}
      mobileOpen={mobileOpen}
      onNavigate={() => setMobileOpen(false)}
      onStartGuide={() => { setMobileOpen(false); setGuideOpen(true) }}
    />
    <div className={`main-shell ${collapsed ? 'main-shell-expanded' : ''}`}>
      <Header selectedMonth={selectedMonth} onMonthChange={setSelectedMonth} onMenuClick={() => setMobileOpen(true)}/>
      <main className="main-content"><Outlet context={{ selectedMonth, setSelectedMonth } satisfies LayoutContext}/></main>
    </div>
    <GuidedTour open={guideOpen} onClose={closeGuide}/>
  </div>
}
