import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Compass, Sparkles, X } from 'lucide-react'
import './GuidedTour.css'

interface Props { open: boolean; onClose: () => void }
interface TourStep { path: string; target: string; eyebrow: string; title: string; description: string }
const STORAGE_KEY = 'pennyflow:onboarding:v1'
const STEPS: TourStep[] = [
  { path: '/', target: '.dashboard-page .dashboard-heading', eyebrow: 'WELCOME TO PENNYFLOW', title: 'Your money, in one clear view.', description: 'This is your starting point. PennyFlow brings your income, spending, debt, savings, and work records together so you can understand the full picture.' },
  { path: '/', target: '.dashboard-page .metric-grid', eyebrow: 'YOUR DASHBOARD', title: 'Start with the big picture.', description: 'These summary cards show the selected month at a glance. Use the month selector in the top bar to review another period.' },
  { path: '/income', target: '.income-page .income-heading', eyebrow: 'MONEY MANAGEMENT · INCOME', title: 'Record what comes in.', description: 'Create income sources such as employment, freelance work, or business income. Record received payments against a source and keep currency conversion details with each entry.' },
  { path: '/expenses', target: '.expenses-page .expenses-heading', eyebrow: 'MONEY MANAGEMENT · EXPENSES', title: 'Give every expense a place.', description: 'Organize spending into categories, record transactions, and set monthly budgets. Your category totals make it easier to spot where your money is going.' },
  { path: '/debts', target: '.debt-page .debt-heading', eyebrow: 'MONEY MANAGEMENT · DEBT', title: 'Keep repayment plans visible.', description: 'Track what you owe, manage monthly payment plans, and record repayments. Principal, interest, and fees remain distinguishable in your debt records.' },
  { path: '/timesheet', target: '.timesheet-page .timesheet-heading', eyebrow: 'MONEY MANAGEMENT · TIMESHEET', title: 'Track work time and estimates.', description: 'Set up job profiles and record work days, leave, or rest days. Timesheet earnings are estimates—keep them separate from income you have actually received.' },
  { path: '/savings', target: '.sg-page .sg-workspace-heading', eyebrow: 'MONEY MANAGEMENT · SAVINGS GOALS', title: 'Turn a target into a habit.', description: 'Create goals, set target dates, and record contributions. Progress is calculated from your contribution history, so the saved balance is not manually edited.' },
  { path: '/reports', target: '.reports-page .reports-heading', eyebrow: 'EXPLORE INSIGHTS', title: 'See the patterns behind your numbers.', description: 'Use Reports to review trends and financial activity across modules. Export or print reports when you need a record outside PennyFlow.' },
  { path: '/settings', target: '.settings-page .settings-heading', eyebrow: 'MAKE IT YOURS', title: 'Finish with your preferences.', description: 'Update your display name, preferred currency, time zone, date format, and account password. Your preferences are saved to your account.' },
]
interface Rect { top: number; left: number; right: number; bottom: number; width: number; height: number }
function saveTourState(value: string) {
  try { window.localStorage.setItem(STORAGE_KEY, value) } catch { /* Storage may be unavailable. */ }
}

export function GuidedTour({ open, onClose }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const [stepIndex, setStepIndex] = useState(0)
  const [spotlight, setSpotlight] = useState<Rect | null>(null)
  const [cardPosition, setCardPosition] = useState({ top: 24, left: 24 })
  const cardRef = useRef<HTMLElement>(null)
  const step = STEPS[stepIndex]

  useEffect(() => {
    if (open) { setStepIndex(0); setSpotlight(null) }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault(); saveTourState('dismissed'); onClose()
      } else if (event.key === 'ArrowRight' && stepIndex < STEPS.length - 1) {
        event.preventDefault(); setStepIndex(index => Math.min(STEPS.length - 1, index + 1))
      } else if (event.key === 'ArrowLeft' && stepIndex > 0) {
        event.preventDefault(); setStepIndex(index => Math.max(0, index - 1))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose, stepIndex])

  useEffect(() => {
    if (!open || !step) return
    if (location.pathname !== step.path) { setSpotlight(null); navigate(step.path); return }
    let measureTimer = 0
    let frame = 0
    let targetElement: HTMLElement | null = null
    const measure = () => {
      if (frame) window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        if (!targetElement) return
        const bounds = targetElement.getBoundingClientRect()
        const pad = 8
        setSpotlight({
          top: Math.max(8, bounds.top - pad), left: Math.max(8, bounds.left - pad),
          right: Math.min(window.innerWidth - 8, bounds.right + pad),
          bottom: Math.min(window.innerHeight - 8, bounds.bottom + pad),
          width: Math.min(window.innerWidth - 16, bounds.width + pad * 2),
          height: Math.min(window.innerHeight - 16, bounds.height + pad * 2),
        })
      })
    }
    const locate = () => {
      const found = document.querySelector(step.target) as HTMLElement | null
      targetElement = found ?? document.querySelector('.main-content') as HTMLElement | null
      if (!targetElement) return
      targetElement.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'center', inline: 'nearest',
      })
      measureTimer = window.setTimeout(measure, 420)
    }
    const initialTimer = window.setTimeout(locate, 220)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.clearTimeout(initialTimer); window.clearTimeout(measureTimer)
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open, step, stepIndex, location.pathname, navigate])

  useEffect(() => {
    if (!open || !spotlight || !cardRef.current) return
    const card = cardRef.current
    const cardHeight = card.offsetHeight
    const cardWidth = Math.min(card.offsetWidth, window.innerWidth - 32)
    const left = Math.max(16, Math.min(spotlight.left + spotlight.width / 2 - cardWidth / 2, window.innerWidth - cardWidth - 16))
    let top = spotlight.bottom + 18
    if (top + cardHeight > window.innerHeight - 16) top = spotlight.top - cardHeight - 18
    if (top < 16 || top + cardHeight > window.innerHeight - 16) top = Math.max(16, window.innerHeight - cardHeight - 16)
    setCardPosition({ top, left })
  }, [spotlight, stepIndex])

  if (!open) return null
  const skip = () => { saveTourState('dismissed'); onClose() }
  const finish = () => { saveTourState('completed'); onClose() }
  const next = () => stepIndex === STEPS.length - 1 ? finish() : setStepIndex(index => Math.min(STEPS.length - 1, index + 1))
  const topHeight = spotlight ? Math.max(0, spotlight.top) : window.innerHeight
  const sideTop = spotlight?.top ?? 0
  const sideHeight = spotlight?.height ?? 0
  const bottomTop = spotlight?.bottom ?? window.innerHeight
  const bottomHeight = spotlight ? Math.max(0, window.innerHeight - bottomTop) : 0

  return <div className="penny-tour" aria-live="polite">
    {!spotlight ? <div className="penny-tour-wait"><span className="penny-tour-spinner"/>Preparing your tour...</div> : <>
      <div className="penny-tour-dimmer penny-tour-top" style={{ top: 0, left: 0, width: '100%', height: topHeight }}/>
      <div className="penny-tour-dimmer penny-tour-left" style={{ top: sideTop, left: 0, width: spotlight.left, height: sideHeight }}/>
      <div className="penny-tour-dimmer penny-tour-right" style={{ top: sideTop, left: spotlight.right, width: Math.max(0, window.innerWidth - spotlight.right), height: sideHeight }}/>
      <div className="penny-tour-dimmer penny-tour-bottom" style={{ top: bottomTop, left: 0, width: '100%', height: bottomHeight }}/>
      <div className="penny-tour-spotlight" style={{ top: spotlight.top, left: spotlight.left, width: spotlight.right - spotlight.left, height: spotlight.bottom - spotlight.top }}/>
    </>}
    <section
      ref={cardRef} className="penny-tour-card" role="dialog" aria-modal="true" aria-labelledby="penny-tour-title"
      style={spotlight ? { top: cardPosition.top, left: cardPosition.left, visibility: 'visible' } : { visibility: 'hidden' }}
    >
      <div className="penny-tour-card-top">
        <div className="penny-tour-brand">
          <span className="penny-tour-mark"><Compass size={17}/></span>
          <span className="penny-tour-brand-copy"><strong>PENNYFLOW</strong><small>PRODUCT TOUR</small></span>
        </div>
        <span className="penny-tour-step">STEP {String(stepIndex + 1).padStart(2, '0')} <i/> {String(STEPS.length).padStart(2, '0')}</span>
        <button type="button" className="penny-tour-close" onClick={skip} aria-label="Close tour"><X size={17}/></button>
      </div>
      <div className="penny-tour-progress-wrap">
        <div className="penny-tour-progress" role="progressbar" aria-label="Tour progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((stepIndex + 1) / STEPS.length * 100)}>
          <span style={{ width: ((stepIndex + 1) / STEPS.length * 100) + '%' }}/>
        </div>
        <span className="penny-tour-progress-value">{Math.round((stepIndex + 1) / STEPS.length * 100)}%</span>
      </div>
      <div className="penny-tour-content" key={stepIndex}>
        <p className="penny-tour-eyebrow">{step.eyebrow}</p>
        <h2 id="penny-tour-title">{step.title}</h2>
        <p className="penny-tour-description">{step.description}</p>
      </div>
      <div className="penny-tour-footer">
        <div className="penny-tour-footer-note"><span className="penny-tour-key">←</span><span className="penny-tour-key">→</span><small>Navigate</small></div>
        <div className="penny-tour-actions">
          <button type="button" className="penny-tour-skip" onClick={skip}>Exit tour</button>
          <button type="button" className="penny-tour-back" onClick={() => setStepIndex(index => Math.max(0, index - 1))} disabled={stepIndex === 0}><ArrowLeft size={14}/> Back</button>
          <button type="button" className="penny-tour-next" onClick={next}>{stepIndex === STEPS.length - 1 ? <>Complete tour <Check size={14}/></> : <>Continue <ArrowRight size={14}/></>}</button>
        </div>
      </div>
      <span className="penny-tour-sparkle"><Sparkles size={15}/></span>
    </section>
  </div>
}
