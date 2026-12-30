-- Run once in Supabase: SQL Editor > New query > paste > Run. Safe to run again.
alter table public.entries add column if not exists updated_at timestamptz;

create or replace function public.stamp_updated() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists stamp_updated on public.entries;
create trigger stamp_updated before insert or update on public.entries
  for each row execute function public.stamp_updated();
