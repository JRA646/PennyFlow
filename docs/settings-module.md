# Settings

The Settings page replaces the /settings placeholder and uses the existing PennyFlow account tables. No schema migration is required.

## Capabilities

- Edit the signed-in user's display name in pf_profiles.
- View the authenticated email address as read-only account identity.
- Save preferred base currency, IANA time zone, and date format in pf_user_settings.
- Preview the selected date and time formats before saving.
- Change the authenticated user's password through Supabase Auth; passwords are never stored in application tables.
- Notify the application header after profile changes so the account name refreshes without a full page reload.

## Data sources

- pf_profiles (primary key id references auth.users.id)
- pf_user_settings (primary key user_id references auth.users.id)
- Supabase Auth user record (email and account created_at)
- Supabase Auth updateUser for password changes

## Preferences behavior

The base currency preference is saved as the user's preferred denomination. Existing finance modules currently store PHP-equivalent values for income, expenses, and savings reporting, and debt totals remain in their native currency. Changing this preference does not rewrite historical records, perform an FX conversion, or silently relabel existing amounts. Existing finance modules retain their current PHP reporting behavior until default-currency behavior is deliberately wired into those entry forms.

The time zone and date format are saved preferences and shown in a live preview on this page. Existing module date formatting is unchanged by this version.

## Security

Every database operation obtains the current user from supabase.auth.getUser(). Profile writes use the authenticated user's id and the existing profile owner policy. Preferences are scoped by user_id and protected by the existing pf_user_settings owner policy. Password updates are sent to Supabase Auth only.
