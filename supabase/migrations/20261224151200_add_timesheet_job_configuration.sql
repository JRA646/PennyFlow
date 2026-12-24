create table public.pf_timesheet_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  hourly_rate numeric(14,4) not null default 0,
  rate_currency char(3) not null default 'PHP',
  exchange_rate_to_php numeric(18,8) not null default 1,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pf_timesheet_jobs_name_check check (length(btrim(name)) > 0),
  constraint pf_timesheet_jobs_hourly_rate_check check (hourly_rate >= 0),
  constraint pf_timesheet_jobs_currency_check check (rate_currency ~ '^[A-Z]{3}$'),
  constraint pf_timesheet_jobs_exchange_rate_check check (exchange_rate_to_php > 0),
  constraint pf_timesheet_jobs_php_fx_check check (rate_currency <> 'PHP' or exchange_rate_to_php = 1),
  constraint pf_timesheet_jobs_user_id_id_key unique (user_id, id)
);

create unique index pf_timesheet_jobs_user_name_key
  on public.pf_timesheet_jobs (user_id, lower(btrim(name)));
create index pf_timesheet_jobs_user_active_idx
  on public.pf_timesheet_jobs (user_id, is_active, name);

alter table public.pf_timesheet_jobs enable row level security;
revoke all on table public.pf_timesheet_jobs from anon, authenticated;
grant select, insert, update, delete on table public.pf_timesheet_jobs to authenticated;
create policy pf_timesheet_jobs_owner_all
  on public.pf_timesheet_jobs
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop trigger if exists pf_timesheet_jobs_set_updated_at on public.pf_timesheet_jobs;
create trigger pf_timesheet_jobs_set_updated_at
  before update on public.pf_timesheet_jobs
  for each row execute function public.pf_set_updated_at();

alter table public.pf_timesheet_entries add column job_id uuid;
alter table public.pf_timesheet_entries
  add constraint pf_timesheet_entries_job_fk
  foreign key (user_id, job_id)
  references public.pf_timesheet_jobs (user_id, id)
  on delete restrict;

alter table public.pf_timesheet_entries
  drop constraint if exists pf_timesheet_entries_user_work_date_key;
create unique index pf_timesheet_entries_user_job_date_key
  on public.pf_timesheet_entries (user_id, job_id, work_date)
  where job_id is not null;
create index pf_timesheet_entries_user_job_idx
  on public.pf_timesheet_entries (user_id, job_id, work_date desc);
