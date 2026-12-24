import { useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, WalletCards } from 'lucide-react'
import { supabase } from '../../../lib/supabase'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setLoading(true)
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setLoading(false)
    if (authError) {
      setError(authError.message)
      return
    }
    setNotice('Signed in successfully. Loading your workspace...')
    navigate((location.state as { from?: string } | null)?.from || '/', { replace: true })
  }

  return <main className="auth-page">
    <div className="auth-brand"><span className="auth-brand-mark"><WalletCards size={21}/></span><span><strong>PennyFlow</strong><small>PERSONAL FINANCE</small></span></div>
    <section className="auth-card">
      <div className="auth-card-icon"><LockKeyhole size={21}/></div>
      <p className="eyebrow">WELCOME BACK</p>
      <h1>Sign in to PennyFlow</h1>
      <p className="auth-description">Access your financial overview and manage your money securely.</p>
      <form onSubmit={submit} className="auth-form">
        <label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required/></label>
        <label>Password<span className="password-field"><input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter your password" autoComplete="current-password" required/><button type="button" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={16}/> : <Eye size={16}/>}</button></span></label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        {notice && <p className="auth-success" role="status">{notice}</p>}
        <button className="button button-primary auth-submit" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}<ArrowRight size={16}/></button>
      </form>
      <p className="auth-security-note"><LockKeyhole size={13}/> Your financial data is protected by Supabase authentication and row-level security.</p>
    </section>
    <p className="auth-footer">PennyFlow · Your money, in flow.</p>
  </main>
}
