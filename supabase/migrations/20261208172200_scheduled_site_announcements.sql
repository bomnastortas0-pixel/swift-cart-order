alter table public.home_items
  add column unit_id text,
  add column starts_at timestamptz,
  add column ends_at timestamptz;

alter table public.home_items
  add constraint home_items_valid_schedule
  check (starts_at is null or ends_at is null or ends_at > starts_at);

create index home_items_active_announcements_schedule_idx
  on public.home_items (active, starts_at, ends_at)
  where kind = 'aviso';
