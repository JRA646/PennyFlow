import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Compass, Lightbulb, MessageCircle, Sparkles, Volume2, VolumeX, X } from 'lucide-react'
import './GuidedTour.css'

interface Props { open: boolean; onClose: () => void }
interface TourStep { id: string; path: string; target: string; module: string; eyebrow: string; title: string; description: string; sample: string; why: string }
type NpcReply = 'intro' | 'example' | 'why'
type NpcPose = 'idle' | 'pointing' | 'speaking' | 'celebrating'

const STORAGE_KEY = 'pennyflow:onboarding:v1'
const STEPS: TourStep[] = [
  {
    "id": "dashboard-home",
    "path": "/",
    "target": ".dashboard-page .dashboard-heading",
    "module": "Dashboard",
    "eyebrow": "WORKSPACE · OVERVIEW",
    "title": "Start from your financial home base.",
    "description": "Welcome! I’m Penny, your guide. The Dashboard brings together the activity you record across PennyFlow so you can see the bigger picture.",
    "sample": "Example: Start with one month, such as December 2026. Review the income, expenses, savings, and debt activity recorded for that period.",
    "why": "A single overview helps you notice changes and decide which area deserves attention. The dashboard is only as accurate as the entries you record."
  },
  {
    "id": "dashboard-summary",
    "path": "/",
    "target": ".dashboard-page .metric-grid",
    "module": "Dashboard",
    "eyebrow": "WORKSPACE · SUMMARY CARDS",
    "title": "Read your monthly snapshot.",
    "description": "These cards summarize your key monthly numbers. Use them as a quick check, then open the related module when you need the details behind a total.",
    "sample": "Example: If income is ₱40,000 and expenses are ₱18,000, the difference is ₱22,000 before considering transfers or other items not included in that metric.",
    "why": "The summary helps you scan your month quickly. It should guide investigation, not replace checking the underlying ledger."
  },
  {
    "id": "dashboard-quick-entry",
    "path": "/",
    "target": ".dashboard-page .heading-actions",
    "module": "Dashboard",
    "eyebrow": "WORKSPACE · QUICK ENTRY",
    "title": "Capture a transaction quickly.",
    "description": "Quick Entry is the shortcut for recording a simple income or expense without navigating away from the Dashboard. Use the dedicated module when you need to manage sources, categories, or more detailed records.",
    "sample": "Example only: Record a ₱2,500 grocery expense with its date, category, and merchant. This sample is for practice and will not be saved.",
    "why": "Capturing transactions close to when they happen reduces forgotten entries. Keep the category or income source accurate so reports remain useful."
  },
  {
    "id": "income-sources",
    "path": "/income",
    "target": ".income-page .income-heading-actions",
    "module": "Income",
    "eyebrow": "MONEY MANAGEMENT · INCOME SOURCES",
    "title": "Step 1 — Set up where money comes from.",
    "description": "Start by adding income sources. Use a separate source for each meaningful stream, such as employment, freelance work, or a business.",
    "sample": "Example source: Primary employment · Type: Employment · Currency: PHP. Another source could be Freelance projects.",
    "why": "Sources let you compare income streams and attach payments to the right origin. Create the source before recording its first payment."
  },
  {
    "id": "income-payment",
    "path": "/income",
    "target": ".income-page .income-heading-actions",
    "module": "Income",
    "eyebrow": "MONEY MANAGEMENT · RECORD INCOME",
    "title": "Step 2 — Record money after you receive it.",
    "description": "Use Record income for payments that have actually arrived. Choose the source, amount, currency, date received, and any useful reference.",
    "sample": "Example payment: Primary employment · ₱35,000 · Received 25 Dec 2026 · Description: Monthly salary. This is sample data only.",
    "why": "Recording the actual received amount keeps expected income separate from cash that has reached you. For foreign currency, save the rate used for that payment."
  },
  {
    "id": "income-ledger",
    "path": "/income",
    "target": ".income-page .income-records-header",
    "module": "Income",
    "eyebrow": "MONEY MANAGEMENT · INCOME LEDGER",
    "title": "Step 3 — Review sources and payment history.",
    "description": "Use the Transactions and Sources views to review the ledger. Search or filter records when you need to check a particular payment.",
    "sample": "Example check: Filter to Primary employment, then confirm the date, description, original currency amount, and PHP equivalent for each payment.",
    "why": "A quick review catches missing or misclassified entries before they flow into your monthly summaries and reports."
  },
  {
    "id": "expense-categories",
    "path": "/expenses",
    "target": ".expenses-page .expenses-heading-actions",
    "module": "Expenses & Budget",
    "eyebrow": "MONEY MANAGEMENT · CATEGORIES",
    "title": "Step 1 — Organize the spending first.",
    "description": "Create categories that reflect how you spend. Keep the list practical: broad enough to maintain, but detailed enough to make decisions.",
    "sample": "Example categories: Housing, Groceries, Utilities, Transportation, Healthcare, and Giving. Categories can be grouped as Needs, Wants, Savings, Debt, or Other.",
    "why": "Consistent categories make spending patterns visible. Too many overlapping categories make it harder to keep records accurate."
  },
  {
    "id": "expense-budgets",
    "path": "/expenses",
    "target": ".expenses-page .expense-tabs",
    "module": "Expenses & Budget",
    "eyebrow": "MONEY MANAGEMENT · MONTHLY BUDGETS",
    "title": "Step 2 — Give categories a monthly limit.",
    "description": "Open the Budgets view and set a planned amount for each category and month. Compare actual spending with the plan as the month progresses.",
    "sample": "Example budget: Groceries ₱8,000 for the month. If recorded spending reaches ₱6,000, the remaining amount is ₱2,000.",
    "why": "A budget is a decision made before spending. Reviewing the remaining amount helps you adjust before the limit is exceeded."
  },
  {
    "id": "expense-record",
    "path": "/expenses",
    "target": ".expenses-page .expense-records-heading",
    "module": "Expenses & Budget",
    "eyebrow": "MONEY MANAGEMENT · RECORD EXPENSES",
    "title": "Step 3 — Record each purchase or bill.",
    "description": "Add an expense with its category, amount, currency, transaction date, and merchant or description. Use the date the expense occurred.",
    "sample": "Example transaction: Groceries · ₱2,500 · Merchant: Local supermarket · Date: 25 Dec 2026. Sample only; nothing is written to your ledger.",
    "why": "A budget without actual transactions is just a target. Regular entries are what make category totals and budget progress meaningful."
  },
  {
    "id": "debt-accounts",
    "path": "/debts",
    "target": ".debt-page .debt-heading-actions",
    "module": "Debt Center",
    "eyebrow": "MONEY MANAGEMENT · DEBT ACCOUNTS",
    "title": "Step 1 — Add each account you owe.",
    "description": "Create a debt record with the creditor, debt name, original balance, interest rate, currency, and payment details. Use the actual terms from your lender.",
    "sample": "Illustrative account: Credit card · Opening balance ₱45,000 · Annual interest 24%. Replace these sample figures with the exact terms on your statement.",
    "why": "Accurate opening balances and rates are essential. Guessing debt terms will make repayment estimates and progress misleading."
  },
  {
    "id": "debt-plan",
    "path": "/debts",
    "target": ".debt-page .debt-tabs",
    "module": "Debt Center",
    "eyebrow": "MONEY MANAGEMENT · MONTHLY PLAN",
    "title": "Step 2 — Plan the payment before its due date.",
    "description": "Open Monthly plan to set the minimum due, any extra payment target, and the due date for each account.",
    "sample": "Example plan: Minimum due ₱2,500 · Extra target ₱1,000 · Due date: 15th of the month. Confirm the actual minimum with your lender.",
    "why": "A plan turns a balance into a monthly obligation you can prepare for. An extra target is a planning figure, not an automatic payment."
  },
  {
    "id": "debt-payments",
    "path": "/debts",
    "target": ".debt-page .debt-tabs",
    "module": "Debt Center",
    "eyebrow": "MONEY MANAGEMENT · PAYMENT HISTORY",
    "title": "Step 3 — Record what you actually paid.",
    "description": "Open Payments to record completed repayments. Keep principal, interest, and fees separate when your statement provides that breakdown.",
    "sample": "Example payment: Principal ₱1,800 · Interest ₱600 · Fees ₱100 · Total ₱2,500. The sample is not a payment instruction.",
    "why": "A total payment alone does not show how much reduced the principal. The breakdown makes the remaining balance more understandable."
  },
  {
    "id": "timesheet-jobs",
    "path": "/timesheet",
    "target": ".timesheet-page .timesheet-heading-actions",
    "module": "Timesheet",
    "eyebrow": "MONEY MANAGEMENT · JOB SETUP",
    "title": "Step 1 — Configure each job or client.",
    "description": "Create a job profile for each role or contract. Enter the real hourly rate, currency, and exchange rate used for PHP estimates.",
    "sample": "Example profile: Freelance development · ₱500 per hour · Currency PHP. Use your agreed rate, not this sample.",
    "why": "The job profile supplies the rate for future entries. Historical entries keep the rate snapshot that applied when they were recorded."
  },
  {
    "id": "timesheet-calendar",
    "path": "/timesheet",
    "target": ".timesheet-page .timesheet-calendar",
    "module": "Timesheet",
    "eyebrow": "MONEY MANAGEMENT · WORK CALENDAR",
    "title": "Step 2 — Understand the calendar.",
    "description": "The calendar shows work, leave, and rest-day entries by date. Select a day to inspect its records and add more than one job entry to the same day.",
    "sample": "Example week: Monday–Friday, 8 hours per workday; Saturday rest day; Sunday rest day. Record the actual schedule you followed.",
    "why": "The calendar makes missing days and overlapping records easier to spot. It also keeps different client or job entries separate."
  },
  {
    "id": "timesheet-hours",
    "path": "/timesheet",
    "target": ".timesheet-page .timesheet-heading-actions",
    "module": "Timesheet",
    "eyebrow": "MONEY MANAGEMENT · RECORD HOURS",
    "title": "Step 3 — Record time worked.",
    "description": "Use Record hours to select a job, date, status, and duration. Check the estimated earnings preview before saving.",
    "sample": "Example entry: 8 hours × ₱500/hour = ₱4,000 estimated earnings. It is an estimate, not proof that the client has paid.",
    "why": "Keeping timesheet estimates separate from actual income prevents double-counting money you have not yet received."
  },
  {
    "id": "savings-goals",
    "path": "/savings",
    "target": ".sg-page .sg-heading-actions",
    "module": "Savings Goals",
    "eyebrow": "MONEY MANAGEMENT · GOAL SETUP",
    "title": "Step 1 — Create a clear savings target.",
    "description": "Create a goal with a name, target amount, currency, and optional target date. Choose a realistic target you can review over time.",
    "sample": "Example goal: Emergency fund · Target ₱50,000 · Currency PHP · Target date: 31 Dec 2027. Illustrative only.",
    "why": "A named target gives your savings a purpose. The target date also helps PennyFlow estimate the monthly pace needed."
  },
  {
    "id": "savings-progress",
    "path": "/savings",
    "target": ".sg-page .sg-goal-grid",
    "module": "Savings Goals",
    "eyebrow": "MONEY MANAGEMENT · PROGRESS",
    "title": "Step 2 — Read the goal progress.",
    "description": "Goal cards show saved so far, target amount, remaining balance, and progress percentage. The balance is calculated from contributions.",
    "sample": "Example: ₱12,500 saved toward a ₱50,000 goal equals 25% progress, with ₱37,500 remaining.",
    "why": "Derived progress avoids manual balance edits. Your contribution history remains the source of truth."
  },
  {
    "id": "savings-contributions",
    "path": "/savings",
    "target": ".sg-page .sg-tabs",
    "module": "Savings Goals",
    "eyebrow": "MONEY MANAGEMENT · CONTRIBUTIONS",
    "title": "Step 3 — Record each transfer into savings.",
    "description": "Use Add contribution to record money moved into an eligible goal. Review Contribution history to edit or remove an incorrect entry.",
    "sample": "Example contribution: Emergency fund · ₱2,000 · Date: 25 Dec 2026. Example only; no contribution is created by this tour.",
    "why": "A contribution is a record of money actually moved into the goal. Do not record a planned transfer as completed savings."
  },
  {
    "id": "reports-range",
    "path": "/reports",
    "target": ".reports-page .reports-filter",
    "module": "Reports & Insights",
    "eyebrow": "EXPLORE INSIGHTS · DATE RANGE",
    "title": "Step 1 — Choose the period you want to understand.",
    "description": "Set the date range or use a preset to focus the report. Use the same period when comparing trends across different views.",
    "sample": "Example review: 1 Jul 2026 to 31 Dec 2026. A six-month window can help reveal recurring patterns that a single month may hide.",
    "why": "A useful report starts with a well-chosen period. Comparing mismatched date ranges can lead to false conclusions."
  },
  {
    "id": "reports-trends",
    "path": "/reports",
    "target": ".reports-page .report-main-grid",
    "module": "Reports & Insights",
    "eyebrow": "EXPLORE INSIGHTS · ANALYTICS",
    "title": "Step 2 — Connect the numbers to a pattern.",
    "description": "Review cash-flow trends, spending by category, income by source, savings contributions, and budget performance together.",
    "sample": "Example observation: If transport spending rises for three consecutive months, inspect the transactions before changing your budget.",
    "why": "A chart signals where to investigate; the underlying records explain what happened. Do not treat correlation as a cause."
  },
  {
    "id": "reports-export",
    "path": "/reports",
    "target": ".reports-page .reports-heading-actions",
    "module": "Reports & Insights",
    "eyebrow": "EXPLORE INSIGHTS · EXPORT",
    "title": "Step 3 — Keep a copy when you need one.",
    "description": "Export the visible report as CSV or use print for a readable copy. Review the selected date range before sharing a report.",
    "sample": "Example workflow: Select the six-month period, review the totals, then export CSV for your own spreadsheet analysis.",
    "why": "Exports make your information easier to review outside the app. Treat financial exports as sensitive files and store them securely."
  },
  {
    "id": "settings-profile",
    "path": "/settings",
    "target": ".settings-page .settings-nav button:nth-of-type(1)",
    "module": "Settings",
    "eyebrow": "PREFERENCES · PROFILE",
    "title": "Step 1 — Set your account display name.",
    "description": "Profile information controls the name shown around your PennyFlow workspace. Your sign-in email is managed by the authentication provider.",
    "sample": "Example display name: Alex Morgan. This is a placeholder; use the name you want shown in your own workspace.",
    "why": "A recognizable display name makes the account easier to identify. Keep your sign-in email accurate with your authentication provider."
  },
  {
    "id": "settings-preferences",
    "path": "/settings",
    "target": ".settings-page .settings-nav button:nth-of-type(2)",
    "module": "Settings",
    "eyebrow": "PREFERENCES · REGIONAL",
    "title": "Step 2 — Choose regional preferences.",
    "description": "Set your preferred base currency, timezone, and date format. These preferences guide your account experience but do not rewrite historical transaction values.",
    "sample": "Example preferences: PHP · Asia/Manila · 24 Dec 2026 date preview. Select the settings that match your own location and workflow.",
    "why": "Consistent timezone and date preferences reduce confusion when reading entries. Base currency preference does not automatically convert every existing module record."
  },
  {
    "id": "settings-security",
    "path": "/settings",
    "target": ".settings-page .settings-nav button:nth-of-type(3)",
    "module": "Settings",
    "eyebrow": "PREFERENCES · SECURITY",
    "title": "Step 3 — Keep your account secure.",
    "description": "Use the Security section to update your password. Choose a unique password and never share it with anyone.",
    "sample": "Example checklist: Use at least 8 characters, avoid reusing a password from another site, and keep it in a reputable password manager.",
    "why": "A strong unique password reduces the impact of a credential leak on another service. PennyFlow never needs you to tell the guide your password."
  }
]

interface Rect { top: number; left: number; right: number; bottom: number; width: number; height: number }
function saveTourState(value: string) {
  try { window.localStorage.setItem(STORAGE_KEY, value) } catch { /* Storage may be unavailable. */ }
}

function PennyAvatar({ pose }: { pose: NpcPose }) {
  return <div className={'penny-npc-avatar is-' + pose} role="img" aria-label="Penny, your PennyFlow guide">
    <svg viewBox="0 0 112 100" aria-hidden="true">
      <defs>
        <linearGradient id="penny-orbit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e5f1ff"/><stop offset="1" stopColor="#b9d7ff"/></linearGradient>
        <linearGradient id="penny-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#438fe9"/><stop offset="1" stopColor="#225cae"/></linearGradient>
        <linearGradient id="penny-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#304e70"/><stop offset="1" stopColor="#1a3453"/></linearGradient>
      </defs>
      <circle cx="49" cy="50" r="46" fill="url(#penny-orbit)"/>
      <path d="M18 88c4-17 16-25 31-25s27 8 31 25" fill="url(#penny-body)"/>
      <path d="M39 65l10 10 11-10" fill="#f4f8ff"/>
      <rect x="44" y="13" width="10" height="12" rx="5" fill="#347bd0"/>
      <circle cx="49" cy="12" r="5" fill="#8bc7ff" className="penny-npc-antenna"/>
      <path className="penny-npc-idle-arm" d="M74 64 Q83 67 84 76" fill="none" stroke="#347bd0" strokeWidth="7" strokeLinecap="round"/>
      <path className="penny-npc-point-arm" d="M73 63 Q88 56 98 43 M90 43 L99 42 L95 51" fill="none" stroke="#347bd0" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="15" y="34" width="10" height="23" rx="5" fill="#4c8bd6"/>
      <rect x="74" y="34" width="10" height="23" rx="5" fill="#4c8bd6"/>
      <rect x="22" y="22" width="56" height="49" rx="17" fill="#f9fcff" stroke="#b9d2ee" strokeWidth="2"/>
      <rect x="29" y="30" width="42" height="31" rx="11" fill="url(#penny-face)"/>
      <g className="penny-npc-eyes" fill="#8fe0ff"><ellipse cx="41" cy="43" rx="3.2" ry="4.2"/><ellipse cx="59" cy="43" rx="3.2" ry="4.2"/></g>
      <path className="penny-npc-mouth" d="M43 52q7 6 14 0" fill="none" stroke="#8fe0ff" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="33" cy="55" r="2.5" fill="#f39db3" opacity=".7"/><circle cx="67" cy="55" r="2.5" fill="#f39db3" opacity=".7"/>
      <circle cx="73" cy="78" r="4" fill="#9be3cc"/>
    </svg>
    <span className="penny-npc-status"/>
  </div>
}
export function GuidedTour({ open, onClose }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const [stepIndex, setStepIndex] = useState(0)
  const [spotlight, setSpotlight] = useState<Rect | null>(null)
  const [cardPosition, setCardPosition] = useState({ top: 24, left: 24 })
  const [npcReply, setNpcReply] = useState<NpcReply>('intro')
  const [npcPose, setNpcPose] = useState<NpcPose>('idle')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isTyping, setIsTyping] = useState(false)
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const cardRef = useRef<HTMLElement>(null)
  const step = STEPS[stepIndex]
  const moduleNames = [...new Set(STEPS.map(item => item.module))]
  const moduleSteps = STEPS.filter(item => item.module === step.module)
  const moduleNumber = moduleNames.indexOf(step.module) + 1
  const moduleStepNumber = moduleSteps.findIndex(item => item.id === step.id) + 1
  const progressPercent = Math.round((stepIndex + 1) / STEPS.length * 100)
  const npcText = npcReply === 'example' ? step.sample : npcReply === 'why' ? step.why : step.description
  const voiceSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

  useEffect(() => {
    if (open) { setStepIndex(0); setSpotlight(null); setNpcReply('intro'); setNpcPose('idle'); setIsSpeaking(false) }
  }, [open])

  useEffect(() => { setNpcReply('intro') }, [stepIndex])

  useEffect(() => {
    if (!open) return
    setIsTyping(true)
    const typingTimer = window.setTimeout(() => setIsTyping(false), 560)
    return () => window.clearTimeout(typingTimer)
  }, [open, stepIndex, npcReply])

  useEffect(() => {
    if (!open || !voiceSupported) return
    return () => {
      activeUtteranceRef.current = null
      window.speechSynthesis.cancel()
    }
  }, [open, voiceSupported])

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault(); saveTourState('dismissed'); onClose()
      } else if (event.key === 'ArrowRight' && stepIndex < STEPS.length - 1) {
        event.preventDefault(); setNpcPose('pointing'); setStepIndex(index => Math.min(STEPS.length - 1, index + 1))
      } else if (event.key === 'ArrowLeft' && stepIndex > 0) {
        event.preventDefault(); setNpcPose('pointing'); setStepIndex(index => Math.max(0, index - 1))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose, stepIndex])

  useEffect(() => {
    if (!open || !step) return
    setSpotlight(null)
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
  }, [spotlight, stepIndex, npcReply])

  if (!open) return null
  const stopVoice = () => {
    activeUtteranceRef.current = null
    if (voiceSupported) window.speechSynthesis.cancel()
    setIsSpeaking(false)
  }
  const speakText = (title: string, text: string) => {
    if (!voiceSupported || isMuted) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(title + '. ' + text)
    utterance.lang = 'en-US'
    utterance.rate = 0.94
    utterance.pitch = 1.08
    const englishVoice = window.speechSynthesis.getVoices().find(voice => voice.lang.toLowerCase().startsWith('en'))
    if (englishVoice) utterance.voice = englishVoice
    activeUtteranceRef.current = utterance
    utterance.onstart = () => {
      if (activeUtteranceRef.current !== utterance) return
      setIsSpeaking(true)
      setNpcPose('speaking')
    }
    utterance.onend = () => {
      if (activeUtteranceRef.current !== utterance) return
      activeUtteranceRef.current = null
      setIsSpeaking(false)
      setNpcPose('celebrating')
    }
    utterance.onerror = () => {
      if (activeUtteranceRef.current !== utterance) return
      activeUtteranceRef.current = null
      setIsSpeaking(false)
      setNpcPose('idle')
    }
    setIsSpeaking(true)
    setNpcPose('speaking')
    window.speechSynthesis.speak(utterance)
  }
  const chooseReply = (reply: NpcReply) => {
    stopVoice()
    setNpcReply(reply)
    setNpcPose('pointing')
  }
  const speak = () => {
    if (!voiceSupported || isMuted) return
    if (isSpeaking) {
      stopVoice()
      setNpcPose('pointing')
      return
    }
    speakText(step.title, npcText)
  }
  const toggleMute = () => {
    if (!isMuted) stopVoice()
    setIsMuted(value => !value)
  }
  const skip = () => {
    stopVoice()
    saveTourState('dismissed')
    onClose()
  }
  const finish = () => {
    stopVoice()
    saveTourState('completed')
    onClose()
  }
  const moveTo = (index: number, autoplay = false) => {
    const targetIndex = Math.max(0, Math.min(STEPS.length - 1, index))
    stopVoice()
    setNpcPose('pointing')
    setNpcReply('intro')
    setStepIndex(targetIndex)
    if (autoplay && !isMuted) speakText(STEPS[targetIndex].title, STEPS[targetIndex].description)
  }
  const next = () => stepIndex === STEPS.length - 1 ? finish() : moveTo(stepIndex + 1, true)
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
      ref={cardRef} className="penny-tour-card penny-tour-npc-card penny-tour-step-card" role="dialog" aria-modal="true" aria-labelledby="penny-tour-title"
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
        <div className="penny-tour-progress" role="progressbar" aria-label="Tour progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent}>
          <span style={{ width: progressPercent + '%' }}/>
        </div>
        <span className="penny-tour-progress-value">{progressPercent}%</span>
      </div>
      <div className="penny-tour-module-line">
        <span>MODULE {moduleNumber} OF {moduleNames.length}</span>
        <strong>{step.module}</strong>
        <small>STEP {moduleStepNumber} OF {moduleSteps.length}</small>
      </div>
      <div className="penny-chat-shell" key={stepIndex + '-' + npcReply}>
        <div className="penny-chat-header">
          <span className="penny-chat-live-dot"/>
          <span>CHAT WITH PENNY</span>
          <small>{step.module} · {moduleStepNumber}/{moduleSteps.length}</small>
        </div>
        <div className="penny-chat-thread" aria-label="Guided tour conversation">
          <div className="penny-chat-day-divider"><span>{step.eyebrow}</span></div>
          <div className="penny-chat-message penny-chat-assistant">
            <div className="penny-chat-avatar"><PennyAvatar pose={isSpeaking ? 'speaking' : npcPose}/></div>
            <div className="penny-chat-message-body">
              <div className="penny-chat-message-meta"><strong>Penny</strong><span>{isSpeaking ? 'speaking now' : 'your guide'}</span></div>
              {isTyping && npcReply === 'intro' ? <div className="penny-chat-typing" aria-label="Penny is typing"><i/><i/><i/></div> : <div className="penny-chat-bubble penny-chat-bubble-assistant">
                <h2 id="penny-tour-title">{step.title}</h2>
                <p>{step.description}</p>
              </div>}
            </div>
          </div>
          {npcReply !== 'intro' && <>
            <div className="penny-chat-message penny-chat-user">
              <div className="penny-chat-bubble penny-chat-bubble-user">
                {npcReply === 'example' ? 'Show me an example' : 'Why does this matter?'}
              </div>
            </div>
            <div className="penny-chat-message penny-chat-assistant penny-chat-followup">
              <div className="penny-chat-avatar"><PennyAvatar pose={isSpeaking ? 'speaking' : 'pointing'}/></div>
              <div className="penny-chat-message-body">
                <div className="penny-chat-message-meta"><strong>Penny</strong><span>{npcReply === 'example' ? 'practice example' : 'helpful tip'}</span></div>
                {isTyping ? <div className="penny-chat-typing" aria-label="Penny is typing"><i/><i/><i/></div> : <div className="penny-chat-bubble penny-chat-bubble-assistant">
                  {npcReply === 'example' && <div className="penny-chat-demo-label"><Sparkles size={11}/> DEMO ONLY</div>}
                  <p>{npcText}</p>
                  {npcReply === 'example' && <small>This is a learning example. It will not change your PennyFlow records.</small>}
                </div>}
              </div>
            </div>
          </>}
        </div>
        <div className="penny-chat-composer">
          <div className="penny-chat-composer-label"><MessageCircle size={12}/> QUICK REPLIES</div>
          <div className="penny-chat-quick-replies">
            <button type="button" className={npcReply === 'example' ? 'active' : ''} onClick={() => chooseReply(npcReply === 'example' ? 'intro' : 'example')}><Sparkles size={12}/> Show an example</button>
            <button type="button" className={npcReply === 'why' ? 'active' : ''} onClick={() => chooseReply(npcReply === 'why' ? 'intro' : 'why')}><Lightbulb size={12}/> Why it matters</button>
          </div>
          <div className="penny-chat-audio-tools">
            <span>{voiceSupported ? (isMuted ? 'Narration muted' : 'Voice guide') : 'Voice unavailable'}</span>
            <div>
              <button type="button" className={'penny-npc-mute-button' + (isMuted ? ' is-muted' : '')} onClick={toggleMute} disabled={!voiceSupported} aria-pressed={isMuted} title={voiceSupported ? (isMuted ? 'Turn Penny narration on' : 'Mute Penny narration') : 'Voice playback is not supported in this browser'}>
                {isMuted ? <VolumeX size={12}/> : <Volume2 size={12}/>} {isMuted ? 'Unmute' : 'Mute'}
              </button>
              <button type="button" className={'penny-npc-voice-button' + (isSpeaking ? ' is-speaking' : '')} onClick={speak} disabled={!voiceSupported || isMuted} title={isMuted ? 'Unmute to listen' : (isSpeaking ? 'Stop Penny speaking' : 'Listen to Penny')}>
                {isSpeaking ? <VolumeX size={12}/> : <Volume2 size={12}/>} {isSpeaking ? 'Stop' : 'Listen'}
              </button>
            </div>
          </div>
          <p className="penny-npc-voice-note">{voiceSupported ? (isMuted ? 'Penny will stay quiet until you unmute.' : 'Penny speaks automatically when you move to the next step.') : 'Voice playback is unavailable in this browser.'}</p>
        </div>
      </div>
      <div className="penny-tour-footer">
        <div className="penny-tour-footer-note"><span className="penny-tour-key">←</span><span className="penny-tour-key">→</span><small>Navigate</small></div>
        <div className="penny-tour-actions">
          <button type="button" className="penny-tour-skip" onClick={skip}>Exit tour</button>
          <button type="button" className="penny-tour-back" onClick={() => moveTo(stepIndex - 1)} disabled={stepIndex === 0}><ArrowLeft size={14}/> Back</button>
          <button type="button" className="penny-tour-next" onClick={next}>{stepIndex === STEPS.length - 1 ? <>Finish guide <Check size={14}/></> : <>Next step <ArrowRight size={14}/></>}</button>
        </div>
      </div>
      <div className="penny-tour-footer-hint"><span className="penny-tour-key">←</span><span className="penny-tour-key">→</span><small>Use arrow keys to navigate</small></div>
    </section>
  </div>
}
