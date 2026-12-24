# PennyFlow database relationships

This document reflects the live Supabase schema for project papmvkkydeuzoslnymmg. The TypeScript source of truth is generated in src/types/database.types.ts.

## Core relationships

| Parent | Child | Foreign key | Cardinality |
|---|---|---|---|
| auth.users | pf_profiles | pf_profiles.id to auth.users.id | One profile per user |
| auth.users | pf_user_settings | pf_user_settings.user_id to auth.users.id | One settings row per user |
| auth.users | pf_income_sources | user_id to auth.users.id | One user to many sources |
| pf_income_sources | pf_income_entries | (user_id, id) to (user_id, income_source_id) | One source to many entries |
| auth.users | pf_income_entries | user_id to auth.users.id | One user to many entries |
| auth.users | pf_expense_categories | user_id to auth.users.id | One user to many categories |
| pf_expense_categories | pf_expense_transactions | (user_id, id) to (user_id, category_id) | One category to many transactions |
| pf_expense_categories | pf_monthly_budgets | (user_id, id) to (user_id, category_id) | One category to many monthly budgets |
| auth.users | pf_debts | user_id to auth.users.id | One user to many debts |
| pf_debts | pf_debt_monthly_plans | (user_id, id) to (user_id, debt_id) | One debt to many monthly plans |
| pf_debts | pf_debt_payments | (user_id, id) to (user_id, debt_id) | One debt to many payments |
| pf_debt_monthly_plans | pf_debt_payments | (user_id, id, debt_id) to (user_id, debt_monthly_plan_id, debt_id) | One plan to many payments |
| auth.users | pf_savings_goals | user_id to auth.users.id | One user to many goals |
| pf_savings_goals | pf_savings_contributions | (user_id, id) to (user_id, savings_goal_id) | One goal to many contributions |
| auth.users | pf_timesheet_entries | user_id to auth.users.id | One user to many entries |

## Views

- pf_vw_debt_summary: debt balance and repayment progress summary.
- pf_vw_debt_monthly_status: monthly payment-plan status and amount paid.

The debt summary view does not expose a direct relationship in PostgREST metadata, so the dashboard filters it by the authenticated user's ID. Debt payment records use declared foreign keys to join debt names.

## Supabase query examples

Income entries with source:

```ts
const { data, error } = await supabase
  .from('pf_income_entries')
  .select('id, amount_php, received_date, pf_income_sources(name)')
```

Expense transactions with category metadata:

```ts
const { data, error } = await supabase
  .from('pf_expense_transactions')
  .select('id, amount_php, transaction_date, pf_expense_categories(name, color)')
```

Debt payments with debt details:

```ts
const { data, error } = await supabase
  .from('pf_debt_payments')
  .select('id, total_amount, payment_date, pf_debts(creditor_name, debt_name)')
```

## Security notes

- PF tables use owner-scoped RLS policies.
- Composite foreign keys include user_id to prevent child rows referencing another user's parent row.
- The browser client uses a publishable key only.
- Do not remove user ownership predicates from database policies. Frontend filters are for query efficiency, not authorization.
- Review view security options separately because PostgreSQL views can bypass underlying table RLS unless configured with security_invoker = true (PostgreSQL 15+).