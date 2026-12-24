# PennyFlow

Personal finance workspace built with React, TypeScript, Vite, Tailwind CSS v4 and Supabase.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- React Router
- Lucide React
- Recharts
- Supabase Auth + PostgreSQL

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   copy .env.example .env.local
   ```

   PowerShell equivalent:

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Set `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` using the publishable key from Supabase project `papmvkkydeuzoslnymmg`.

   The project URL is already shown in `.env.example`. Never place a Supabase service-role or secret key in a browser environment variable.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Verify the production build:

   ```bash
   npm run build
   npm run lint
   ```

## Project structure

```text
src/
  components/
    layout/                 # Shared app shell, sidebar and header
  features/
    dashboard/
      components/           # Dashboard cards, budget and chart widgets
      hooks/
      pages/
      services/             # PF_ Supabase queries
      types.ts
    shared/
  lib/
    supabase.ts
  App.tsx
  App.css
  index.css
  main.tsx
```

## Supabase data

The dashboard reads from PennyFlow tables and views using the `pf_` prefix:

- `pf_income_entries`
- `pf_expense_transactions`
- `pf_vw_debt_summary`
- `pf_debt_payments`
- `pf_timesheet_entries`
- `pf_savings_contributions`
- `pf_monthly_budgets`
- `pf_expense_categories`

All data queries require a signed-in Supabase user because the database uses owner-scoped Row Level Security. Authentication screens and session-aware route guards are a subsequent implementation step.

## Current scope

The reusable responsive application shell, navigation routes and first dashboard page are implemented. Other feature routes currently use a placeholder page. The cash-flow chart uses illustrative historical bars until a real monthly aggregation query is added.
