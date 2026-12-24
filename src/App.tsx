import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { AppLayout } from './components/layout/AppLayout'
import { RequireAuth } from './components/auth/RequireAuth'
import { DashboardPage } from './features/dashboard/pages/DashboardPage'
import { IncomePage } from './features/income/pages/IncomePage'
import { ExpensesPage } from './features/expenses/pages/ExpensesPage'
import { DebtPage } from './features/debts/pages/DebtPage'
import { TimesheetPage } from './features/timesheet/pages/TimesheetPage'
import { ReportsPage } from './features/reports/pages/ReportsPage'
import { SavingsGoalsPage } from './features/savings/pages/SavingsGoalsPage'
import { LoginPage } from './features/auth/pages/LoginPage'
import { PlaceholderPage } from './features/shared/PlaceholderPage'

export default function App() {
  return <Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route element={<RequireAuth><AppLayout/></RequireAuth>}>
      <Route index element={<DashboardPage/>}/>
      <Route path="income" element={<IncomePage/>}/>
      <Route path="expenses" element={<ExpensesPage/>}/>
      <Route path="debts" element={<DebtPage/>}/>
      <Route path="timesheet" element={<TimesheetPage/>}/>
      <Route path="savings" element={<SavingsGoalsPage/>}/>
      <Route path="reports" element={<ReportsPage/>}/>
      <Route path="settings" element={<PlaceholderPage title="Settings"/>}/>
      <Route path="*" element={<Navigate to="/" replace/>}/>
    </Route>
  </Routes>
}
