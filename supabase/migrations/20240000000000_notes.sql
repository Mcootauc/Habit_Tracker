create table public.notes (
  id uuid primary key default gen_random_uuid(),
  short_id serial unique,
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null default 'Untitled',
  content text not null default '',
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index notes_user_starred_created_idx
  on public.notes (user_id, starred desc, created_at desc);

alter table public.notes enable row level security;

create policy "notes_select_own" on public.notes
  for select using (auth.uid() = user_id);
create policy "notes_insert_own" on public.notes
  for insert with check (auth.uid() = user_id);
create policy "notes_update_own" on public.notes
  for update using (auth.uid() = user_id);
create policy "notes_delete_own" on public.notes
  for delete using (auth.uid() = user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

create trigger notes_set_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();
