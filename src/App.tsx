import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { DashboardPage } from './features/dashboard/pages/DashboardPage'
function PlaceholderPage({ title }: { title: string }) {
  return <div className="page-content"><div className="page-heading"><div><p className="eyebrow">PENNYFLOW WORKSPACE</p><h1>{title}</h1><p className="page-description">This module is ready for the next implementation milestone.</p></div></div><section className="panel empty-module"><div className="empty-icon">✦</div><h2>{title} is coming next</h2><p>The navigation and application shell are connected. This module will use the existing PF_ database tables.</p></section></div>
}
export default function App() {
  return <Routes><Route element={<AppLayout />}><Route index element={<DashboardPage />} /><Route path="income" element={<PlaceholderPage title="Income" />} /><Route path="expenses" element={<PlaceholderPage title="Expenses & Budget" />} /><Route path="debts" element={<PlaceholderPage title="Debt Center" />} /><Route path="timesheet" element={<PlaceholderPage title="Timesheet" />} /><Route path="savings" element={<PlaceholderPage title="Savings Goals" />} /><Route path="reports" element={<PlaceholderPage title="Reports" />} /><Route path="settings" element={<PlaceholderPage title="Settings" />} /><Route path="*" element={<Navigate to="/" replace />} /></Route></Routes>
}