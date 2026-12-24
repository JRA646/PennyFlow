# Reports & Analytics

The Reports page replaces the /reports placeholder. It is a read-only reporting layer over existing PennyFlow tables. No schema migration is required.

## Capabilities

- Filter by inclusive start and end dates, with 30-day, 3-month, 6-month, and year-to-date presets.
- Summarize actual income, expenses, and operating cash flow (income minus expenses).
- Show savings contributions separately from expenses because transfers into savings goals are not ordinary spending.
- Chart monthly income, expenses, and savings contributions using stored PHP equivalents.
- Rank expense categories and income sources by PHP equivalent.
- Compare each monthly category budget against actual spending in that category and month.
- Show debt repayments with principal, interest, and fees grouped by the debt's original currency.
- Report timesheet hours and estimated earnings independently from actual income entries.
- Search and filter cross-module activity.
- Export every activity row in the selected period to CSV or print the report.

## Data sources

- pf_income_entries and pf_income_sources
- pf_expense_transactions and pf_expense_categories
- pf_monthly_budgets
- pf_debt_payments and pf_debts
- pf_savings_contributions and pf_savings_goals
- pf_timesheet_entries and pf_timesheet_jobs

## Accounting rules

- Income and expense totals use database-generated historical amount_php values.
- Net operating cash flow is recorded income minus recorded expenses. It does not deduct savings transfers or debt repayments, which are presented separately.
- Savings contributions use each row's stored PHP equivalent and remain separate from expense totals.
- Budget planned amounts are PHP, matching the expense module's validation. Actual spending is matched to the same category and budget month. For partial-month report ranges, actuals reflect only the selected dates while the plan remains the full monthly amount.
- Debt payments have no historical FX field in the debt ledger. Principal, interest, fees, and total repayment are grouped by the linked debt's native currency and are never added across currencies.
- Timesheet earnings use the generated PHP estimate from each entry. They are not treated as actual received income.

## Security and performance

Every read obtains the current user from supabase.auth.getUser() and filters by user_id. Existing row-level security policies remain the primary access control. Each dataset is fetched in deterministic 1,000-row pages to avoid silently truncating long periods.
