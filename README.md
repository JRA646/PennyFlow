# PennyFlow

Personal finance workspace built with React, TypeScript, Vite, Tailwind CSS v4 and Supabase.

## Stack

- React 19 + TypeScript
- Vite + Tailwind CSS v4
- React Router
- Recharts for interactive charts
- Lucide React icons
- Supabase Auth + PostgreSQL + Row Level Security

## Getting started

```powershell
npm install
Copy-Item .env.example .env.local
```

Set VITE_SUPABASE_PUBLISHABLE_KEY in .env.local using the publishable key from Supabase project papmvkkydeuzoslnymmg. The project URL is already in .env.example.

Never put a Supabase service-role or secret key in a browser environment variable.

Start and verify:

```powershell
npm run dev
npm run build
npm run lint
```

## Structure

- components/auth: session guard
- components/layout: sidebar, header, application shell
- features/auth/pages: Supabase sign-in page
- features/dashboard/pages: dashboard page
- features/dashboard/services: dashboard queries and transaction writes
- features/dashboard/types: dashboard view models
- features/income/pages: income transactions and source management
- features/income/services: user-scoped income queries and CRUD operations
- features/income/types: income module view models and form contracts
- features/expenses/pages: expense transactions, budgets and category management
- features/expenses/services: user-scoped expense and budget queries/CRUD
- features/expenses/types: expenses domain contracts and view models
- features/debts: debt accounts, monthly plans, payments and balances
- features/timesheet: job/client profiles, per-job hourly rates, interactive monthly daily-record calendar, multi-job date entries, hour/minute duration entry, leave/rest-day tracking and earnings estimates by currency
- features/reports: date-filtered cross-module reporting, financial trends, breakdowns, budget comparisons and CSV export
- features/settings: account profile, regional preferences and password management
- features/savings: goal management, contribution ledger, progress calculations and historical PHP conversions
- features/shared: shared placeholder page
- lib/supabase.ts: typed Supabase client
- types/database.types.ts: generated live database types

## Supabase relationships

The dashboard uses the live PF schema and generated relationship metadata. Nested queries use database foreign keys rather than duplicating related labels.

- Income entries to income sources
- Expense transactions to expense categories
- Monthly budgets to expense categories
- Debt payments to debts and monthly debt plans
- Savings contributions to savings goals
- Finance records to authenticated users through owner-scoped RLS

See docs/database-relationships.md for the relationship map.

## Security

- The app requires an authenticated Supabase session.
- Sign-in uses Supabase email/password authentication.
- The frontend uses only the publishable key.
- Queries rely on Row Level Security; client filters are not a replacement for RLS.
- Generated database types are checked into src/types/database.types.ts.

## Current implementation

Implemented: responsive collapsible navigation and mobile drawer; functional month selector, module search, notification panel and profile menu; Supabase sign-in and session guard; typed database client and live generated database types; dashboard data service with real PF table joins; interactive six-month cash-flow area chart; budget progress, recent activity and monthly snapshot; income ledger and source management; expense ledger, category management and monthly budgets; debt portfolio, monthly repayment plans and payment tracking; job-aware timesheet with an interactive daily-record calendar, multi-job dates, separate hour/minute entry, rate snapshots, leave/rest-day handling and estimated earnings; savings goals with contribution history, progress tracking and currency-aware summaries; Reports & Analytics with cross-module date ranges, cash-flow trends, category/source breakdowns, budget comparisons, debt/savings/timesheet reporting, CSV export and print; account settings for profile, currency/time-zone/date preferences and password management.

The notification panel reads outstanding planned debt payments. Dashboard historical cash flow is derived from real income and expense rows.

See docs/income-module.md, docs/expenses-budget-module.md, docs/debt-center-module.md, docs/timesheet-module.md, docs/savings-goals-module.md, docs/reports-module.md and docs/settings-module.md for feature details.
