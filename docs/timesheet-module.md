# Timesheet module

The Timesheet module replaces the /timesheet placeholder and uses the existing pf_timesheet_entries table.

## Capabilities
- Record one daily entry per date, with work, leave, or rest-day status.
- Add, edit, search, filter, and delete daily records.
- Track daily work duration, hourly rate, rate currency, historical exchange rate to PHP, and notes.
- Show selected-month hours, estimated PHP earnings, work-day count, leave count, and rest-day count.
- Show a six-month hours trend and native earnings grouped by rate currency.
- Use the selected month from the application header.

## Data source and rules
The module reads and writes pf_timesheet_entries. The table has a unique constraint on user_id and work_date, so the app allows one daily record per date.
- duration_minutes must be from 0 through 1440.
- status is work, leave, or restday.
- Leave and rest-day records must have zero duration.
- Hourly rate cannot be negative. Exchange rate to PHP must be greater than zero.
- earnings_native and earnings_php are generated database columns. They are calculated as duration_minutes / 60 * hourly_rate, and the PHP equivalent multiplies the result by exchange_rate_to_php. The client never submits these generated fields.
- Currency totals are displayed by currency rather than adding unlike currencies.
- PHP equivalent is calculated using the exchange rate saved on each entry; foreign exchange rates are manually entered historical assumptions, not fetched live.
- The schema has no clock-in, clock-out, unpaid-break, overtime, approval, or paid-leave fields. The module records total daily minutes and estimates earnings; it is not an attendance clock or payroll approval workflow.

## Security
Every service call obtains the signed-in user with supabase.auth.getUser() and filters reads, updates, and deletes by user_id. Inserts set user_id from the authenticated session. The table has RLS enabled with an authenticated owner policy that checks auth.uid() = user_id.
