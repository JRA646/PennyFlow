# Expenses & Budget module

This module uses the existing PF tables and does not require a schema migration.

## Data model

- `pf_expense_categories`: user-owned categories, group, color, icon and active status.
- `pf_expense_transactions`: user-owned expenses with optional category, amount/currency, transaction date, merchant, description and generated PHP equivalent.
- `pf_monthly_budgets`: monthly budget allocation per category, stored in PHP.

Relationships:
- `pf_expense_transactions(user_id, category_id)` references `pf_expense_categories(user_id, id)`.
- `pf_monthly_budgets(user_id, category_id)` references `pf_expense_categories(user_id, id)`.
- The budget table has a unique key on `(user_id, category_id, month_start)`; the service uses this constraint for safe upsert behavior.
- All three tables have RLS enabled and service reads/writes are scoped to the authenticated user.

## Features

- Selected-month expense total, budget remaining, budget utilization and transaction count.
- Six-month spending trend based on actual expenses.
- Selected-month category spending mix.
- Search and filter transactions by category and group.
- Add, edit and delete expense transactions.
- Multi-currency expenses with a manually entered exchange rate for the transaction date.
- PHP equivalent is calculated by the database generated `amount_php` column.
- Create, edit, activate and deactivate categories. Categories are deactivated, not deleted, to preserve historical expense and budget relationships.
- Create or update monthly budgets by category.
- Budget-versus-actual, remaining amount and over-budget status.

## Currency policy

Expense transactions may be in supported three-letter currencies. The user records the exchange rate to PHP for the transaction date; Postgres generates `amount_php`.

Monthly budgets are entered only in PHP. The budget table does not contain an exchange-rate field, so allowing a non-PHP budget would make comparison with generated PHP expense totals ambiguous. The service enforces PHP budgets.

## Service API

- `getExpenseOverview(month)`
- `createExpenseTransaction(input)`
- `updateExpenseTransaction(id, input)`
- `deleteExpenseTransaction(id)`
- `createExpenseCategory(input)`
- `updateExpenseCategory(id, input)`
- `setExpenseCategoryActive(id, isActive)`
- `saveMonthlyBudget(input)`

The UI uses Supabase foreign-key joins from transactions and monthly budgets to their expense category. No category names are copied into transaction or budget rows.
