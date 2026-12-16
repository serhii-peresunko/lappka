-- What people do in the app and what goes wrong, to look into problems. Read it in the dashboard, e.g.:
--   select * from public.app_logs where level = 'error' order by created_at desc limit 100;
-- No emails, names or descriptions are written here. Rows go with the account (on delete cascade).

create table public.app_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  level text not null check (level in ('action', 'error')),
  name text not null check (char_length(name) <= 80),
  detail text check (char_length(detail) <= 500),
  platform text check (char_length(platform) <= 40),
  app_version text check (char_length(app_version) <= 20)
);

create index app_logs_user_idx on public.app_logs (user_id, created_at desc);
create index app_logs_created_idx on public.app_logs (created_at desc);

alter table public.app_logs enable row level security;

create policy "add own logs" on public.app_logs for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- The app can only add rows: it cannot read, change or delete them.
revoke all on public.app_logs from anon, authenticated;
grant insert (level, name, detail, platform, app_version) on public.app_logs to authenticated;
