import { useEffect,useState } from 'react'
import { supabase } from '../../../lib/supabase'
interface DashboardData { income:number;expenses:number;debtBalance:number;debtPaid:number;minutes:number;earnings:number;savings:number; recent:Array<{id:string;title:string;subtitle:string;date:string;amount:number;kind:'income'|'expense'|'debt'}> }
const num=(value:number|string|null|undefined)=>Number(value??0)
const money=(value:number)=>`₱${value.toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}`
const dateText=(value:string)=>new Intl.DateTimeFormat('en-PH',{day:'2-digit',month:'short'}).format(new Date(`${value}T00:00:00`))
function monthRange() {
 const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),1),next=new Date(now.getFullYear(),now.getMonth()+1,1)
 const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
 return {start:iso(start),next:iso(next)}
}
async function loadDashboard():Promise<DashboardData> {
 const {start,next}=monthRange()
 const [income,expenses,debts,payments,timesheets,savings,ri,re,recentDebt]=await Promise.all([
  supabase.from('pf_income_entries').select('amount_php').gte('received_date',start).lt('received_date',next),
  supabase.from('pf_expense_transactions').select('amount_php').gte('transaction_date',start).lt('transaction_date',next),
  supabase.from('pf_vw_debt_summary').select('remaining_balance'),
  supabase.from('pf_debt_payments').select('total_amount').gte('payment_date',start).lt('payment_date',next),
  supabase.from('pf_timesheet_entries').select('duration_minutes,earnings_php').gte('work_date',start).lt('work_date',next),
  supabase.from('pf_savings_contributions').select('amount_php').gte('contribution_date',start).lt('contribution_date',next),
  supabase.from('pf_income_entries').select('id,amount_php,received_date,description,pf_income_sources(name)').order('received_date',{ascending:false}).limit(5),
  supabase.from('pf_expense_transactions').select('id,amount_php,transaction_date,description,merchant').order('transaction_date',{ascending:false}).limit(5),
  supabase.from('pf_debt_payments').select('id,total_amount,payment_date,pf_debts(creditor_name,debt_name)').order('payment_date',{ascending:false}).limit(5)
 ])
 const errors=[income.error,expenses.error,debts.error,payments.error,timesheets.error,savings.error,ri.error,re.error,recentDebt.error].filter(Boolean)
 if(errors.length) throw new Error(errors.map(e=>e?.message).join(' · '))
 const recent=[
  ...(ri.data??[]).map(r=>({id:`i-${r.id}`,title:r.pf_income_sources?.name??r.description??'Income',subtitle:'Income received',date:r.received_date,amount:num(r.amount_php),kind:'income' as const})),
  ...(re.data??[]).map(r=>({id:`e-${r.id}`,title:r.merchant??r.description??'Expense',subtitle:'Expense recorded',date:r.transaction_date,amount:-num(r.amount_php),kind:'expense' as const})),
  ...(recentDebt.data??[]).map(r=>({id:`d-${r.id}`,title:r.pf_debts?.creditor_name??r.pf_debts?.debt_name??'Debt payment',subtitle:'Debt repayment',date:r.payment_date,amount:-num(r.total_amount),kind:'debt' as const}))
 ].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,7)
 return {
  income:(income.data??[]).reduce((s,r)=>s+num(r.amount_php),0),
  expenses:(expenses.data??[]).reduce((s,r)=>s+num(r.amount_php),0),
  debtBalance:(debts.data??[]).reduce((s,r)=>s+num(r.remaining_balance),0),
  debtPaid:(payments.data??[]).reduce((s,r)=>s+num(r.total_amount),0),
  minutes:(timesheets.data??[]).reduce((s,r)=>s+Number(r.duration_minutes??0),0),
  earnings:(timesheets.data??[]).reduce((s,r)=>s+num(r.earnings_php),0),
  savings:(savings.data??[]).reduce((s,r)=>s+num(r.amount_php),0),
  recent
 }
}
function Metric({label,value,caption,tone,icon}: {label:string;value:string;caption:string;tone:string;icon:string}) {
 return <article className="metric-card panel"><div className="metric-top"><span className={`metric-icon metric-${tone}`}>{icon}</span><span className="metric-period">THIS MONTH</span></div><p className="metric-label">{label}</p><strong className="metric-value">{value}</strong><p className="metric-description">{caption}</p></article>
}
export function DashboardPage() {
 const [data,setData]=useState<DashboardData|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState<string|null>(null)
 const month=new Intl.DateTimeFormat('en-PH',{month:'long',year:'numeric'}).format(new Date())
 useEffect(()=>{let active=true;loadDashboard().then(v=>{if(active)setData(v)}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Unable to load dashboard')}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[])
 const value=(n:number|undefined)=>loading?'—':money(n??0)
 const cash=(data?.income??0)-(data?.expenses??0)-(data?.debtPaid??0)
 return <div className="page-content dashboard-page">
  <div className="page-heading dashboard-heading"><div><p className="eyebrow">YOUR FINANCIAL OVERVIEW</p><h1>Good morning, welcome back.</h1><p className="page-description">Here is what is happening with your money in {month}.</p></div><div className="heading-actions"><span className="button button-secondary">▦ {month}</span><button className="button button-primary">＋ Add transaction</button></div></div>
  {error&&<div className="alert alert-error">Dashboard query failed: {error}</div>}
  <section className="metric-grid"><Metric label="Total income" value={value(data?.income)} caption="Received this month" tone="blue" icon="↙"/><Metric label="Total expenses" value={value(data?.expenses)} caption="Recorded this month" tone="orange" icon="↗"/><Metric label="Outstanding debt" value={value(data?.debtBalance)} caption="Across all active debts" tone="violet" icon="▤"/><Metric label="Savings this month" value={value(data?.savings)} caption="Contributions recorded" tone="green" icon="◇"/></section>
  <section className="dashboard-grid">
   <article className="panel chart-panel"><div className="panel-heading"><div><h2>Cash flow</h2><p>Income and expenses over recent months</p></div><span className="subtle-action">Monthly overview ↗</span></div><div className="chart-legend"><span><i className="legend-income"/>Income</span><span><i className="legend-expense"/>Expenses</span></div><div className="chart-wrap"><div className="chart-bars">{[55,64,58,74,70,84].map((h,i)=><div className="chart-month" key={i}><div className="bars"><i style={{height:`${h}%`}}/><b style={{height:`${h*.65}%`}}/></div><small>{['Jul','Aug','Sep','Oct','Nov','Dec'][i]}</small></div>)}</div></div><p className="chart-note">Chart is illustrative until historical monthly aggregation is added.</p></article>
   <article className="panel budget-panel"><div className="panel-heading"><div><h2>Budget breakdown</h2><p>How your monthly plan is being used</p></div></div><BudgetPreview/></article>
  </section>
  <section className="bottom-grid">
   <article className="panel transactions-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Your latest recorded financial transactions</p></div><span className="subtle-action">View all ↗</span></div>
    {loading?<div className="empty-state">Loading transactions…</div>:data?.recent.length?<div className="transaction-list">{data.recent.map(t=><div className="transaction-row" key={t.id}><div className={`transaction-icon transaction-${t.kind}`}>{t.kind==='income'?'↓':'↑'}</div><div className="transaction-copy"><strong>{t.title}</strong><span>{t.subtitle} · {dateText(t.date)}</span></div><strong className={t.amount>=0?'amount-positive':'amount-negative'}>{t.amount>=0?'+':'−'}{money(Math.abs(t.amount))}</strong></div>)}</div>:<div className="empty-state">No transactions recorded this month.</div>}
   </article>
   <article className="panel insight-panel"><div className="panel-heading"><div><h2>Monthly snapshot</h2><p>A quick look at your month</p></div></div><div className="snapshot-row"><span>Available cash flow</span><strong className={cash>=0?'amount-positive':'amount-negative'}>{value(cash)}</strong></div><div className="snapshot-row"><span>Debt payments</span><strong>{value(data?.debtPaid)}</strong></div><div className="snapshot-row"><span>Timesheet earnings <small>estimated</small></span><strong>{value(data?.earnings)}</strong></div><div className="snapshot-row"><span>Hours worked</span><strong>{loading?'—':`${Math.floor((data?.minutes??0)/60)}h ${(data?.minutes??0)%60}m`}</strong></div><div className="snapshot-footer">Estimated timesheet earnings are not counted as received cash.</div></article>
  </section><p className="dashboard-footnote">PennyFlow · Personal finance, made clearer.</p>
 </div>
}
function BudgetPreview() {
 const [items,setItems]=useState<Array<{id:string;name:string;planned:number;spent:number;color:string}>>([])
 const [loading,setLoading]=useState(true)
 useEffect(()=>{let active=true;async function load(){const n=new Date(),s=new Date(n.getFullYear(),n.getMonth(),1),e=new Date(n.getFullYear(),n.getMonth()+1,1),iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
 const [{data:plans,error:pError},{data:expenses,error:eError}]=await Promise.all([supabase.from('pf_monthly_budgets').select('id,category_id,planned_amount,pf_expense_categories(name,color)').eq('month_start',iso(s)),supabase.from('pf_expense_transactions').select('category_id,amount_php').gte('transaction_date',iso(s)).lt('transaction_date',iso(e))])
 if(pError)throw pError;if(eError)throw eError
 const totals=new Map<string,number>();for(const x of expenses??[])if(x.category_id)totals.set(x.category_id,(totals.get(x.category_id)??0)+num(x.amount_php))
 return (plans??[]).map(x=>{const raw=x.pf_expense_categories,cat=Array.isArray(raw)?raw[0]:raw;return{id:x.id,name:cat?.name??'Category',planned:Number(x.planned_amount),spent:totals.get(x.category_id)??0,color:cat?.color??'#2874df'}})}
 load().then(x=>{if(active)setItems(x)}).catch(()=>{if(active)setItems([])}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[])
 if(loading)return <div className="empty-state">Loading budget…</div>
 if(!items.length)return <div className="empty-state">No budget allocated for this month yet.</div>
 return <div className="budget-list">{items.map(x=>{const p=x.planned>0?Math.min(100,x.spent/x.planned*100):0;return <div className="budget-row" key={x.id}><div className="budget-row-top"><span className="budget-category"><i style={{background:x.color}}/>{x.name}</span><strong>{money(x.spent)}</strong></div><div className="progress-track"><span style={{width:`${p}%`,background:x.color}}/></div><div className="budget-row-bottom"><span>{Math.round(p)}% used</span><span>of {money(x.planned)}</span></div></div>})}</div>
}
