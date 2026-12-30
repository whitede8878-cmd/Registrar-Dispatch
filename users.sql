-- Run after setup.sql. Safe to run again; keeps existing records.
alter table public.entries add column if not exists added_by text not null default '';

-- The database itself records who added an entry; it cannot be faked or changed
create or replace function public.stamp_user() returns trigger language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.added_by := coalesce(split_part(auth.jwt()->>'email','@',1), '');
  else
    new.added_by := old.added_by;
  end if;
  return new;
end $$;
drop trigger if exists stamp_user on public.entries;
create trigger stamp_user before insert or update on public.entries
  for each row execute function public.stamp_user();

revoke all on public.entries from anon;
grant select, insert, update, delete on public.entries to authenticated;
drop policy if exists "view" on public.entries;
drop policy if exists "add" on public.entries;
drop policy if exists "edit" on public.entries;
drop policy if exists "remove" on public.entries;
drop policy if exists "office" on public.entries;
drop policy if exists "view docs" on storage.objects;
drop policy if exists "add docs" on storage.objects;

create policy "office" on public.entries for all to authenticated
  using (auth.jwt()->>'email' like '%@dispatch.example.com')
  with check (auth.jwt()->>'email' like '%@dispatch.example.com');
create policy "view docs" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and auth.jwt()->>'email' like '%@dispatch.example.com');
create policy "add docs" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and auth.jwt()->>'email' like '%@dispatch.example.com');
