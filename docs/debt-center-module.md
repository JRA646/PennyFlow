# Debt Center

The Debt Center replaces the /debts placeholder and uses the existing Supabase debt model.

## Capabilities
- Create and update debt accounts with creditor, debt name, currency, opening balance, APR, minimum payment, extra target, due day, status, and notes.
- Display current outstanding principal, total paid, principal paid, interest paid, fees paid, and repayment progress from pf_vw_debt_summary.
- Group portfolio balances and payment totals by currency. Different currencies are never added together.
- Upsert one monthly repayment plan per debt and month using the existing user_id, debt_id, month_start unique key.
- Record payments with a principal / interest / fees split, optional monthly-plan association, payment date, reference, and notes.
- Prevent recorded principal from exceeding the currently reported outstanding principal balance.
- Delete an incorrectly recorded payment; the debt summary and monthly plan status views recalculate from the payment ledger.
- List payment activity for the selected month and five preceding months.

## Data sources
- pf_debts
- pf_debt_monthly_plans
- pf_debt_payments
- pf_vw_debt_summary (security_invoker = true)
- pf_vw_debt_monthly_status (security_invoker = true)

No schema changes or migration are required.

## Data and accounting rules
- A payment total is calculated from principal_paid + interest_paid + fees_paid, matching the database constraint.
- Only principal_paid reduces the remaining principal balance in pf_vw_debt_summary.
- Monthly minimum status is calculated against minimum_due in pf_vw_debt_monthly_status.
- A monthly plan extra_target is a planning field; it does not increase minimum due or count as unpaid minimum.
- Payments inherit the currency from the linked debt. There is no debt FX rate column, so cross-currency aggregates are intentionally not converted or combined.
- Debt accounts are not hard-deleted through the UI. Use account status to pause, close, or mark paid off while retaining history.

## Security
Every service operation obtains the current user with supabase.auth.getUser() and scopes queries by user_id. Existing RLS policies on the three write tables restrict operations to auth.uid(). The two summary views use security_invoker = true, and view reads also include the current user filter.
