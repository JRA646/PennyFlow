# Savings Goals

The Savings Goals page replaces the `/savings` placeholder and uses the existing PennyFlow savings schema. No database migration is required.

## Capabilities

- Create and update savings goals with a name, target amount, currency, optional target date, status, and notes.
- Show goal progress, remaining balance, target date, and an estimated monthly pace needed to meet the target.
- Record, edit, and delete contributions.
- Delete goals only when they have no linked contributions. Goals with contribution history must retain their history; remove contributions individually first or mark the goal as cancelled.
- Derive each goal's saved balance from its contribution history; the saved amount is never manually edited.
- Display contribution activity with the original currency amount, the PHP equivalent, the recorded exchange rate, date, and notes.
- Summarize all contributions in PHP using each contribution's historical exchange-rate snapshot.
- Filter and search goals by name, notes, currency, and status; search contribution activity.
- Preserve goal history by preventing deletion while contributions remain linked. A goal without contributions can be deleted; goals with contributions can be cancelled instead.

## Data sources

- `pf_savings_goals`
- `pf_savings_contributions`

Both tables already existed in the live Supabase schema and already had authenticated owner RLS policies. The generated database types already included both tables and the composite relationship from contributions to goals.

## Data and accounting rules

- A goal's progress is calculated by summing its contributions in the same currency as the goal.
- New contributions inherit their goal's currency. Cross-currency deposits are rejected because the schema stores an FX rate to PHP, not a conversion rate into the goal's currency.
- Each contribution stores an exchange-rate snapshot. PHP contributions use a rate of 1; non-PHP contributions require the user to enter the rate used on that date.
- `amount_php` is a database-generated value, calculated from `amount * exchange_rate_to_php`. The client never writes this generated column.
- The PHP summary uses those historical converted amounts; goal cards continue to show the native goal currency.
- A goal is displayed as completed when its recorded contributions reach or exceed its target. Its stored status remains editable as active, paused, or cancelled.
- A goal's currency cannot be changed after the first contribution. Create a new goal when changing currency.
- Deleting an incorrect contribution recalculates the goal balance from the remaining ledger. Goals themselves are not hard-deleted in the UI.

## Security

Every service operation obtains the current user with `supabase.auth.getUser()` and includes a `user_id` filter. Both tables already have RLS policies that allow authenticated users to operate only on rows where `auth.uid() = user_id`. The contribution-to-goal foreign key also includes `user_id`, preventing a contribution from being attached to another user's goal.
