-- Run once in Supabase: SQL Editor > New query > paste > Run
create table public.entries (
  id text primary key,
  no text not null unique,
  date date not null,
  name text not null,
  place text not null,
  subject text not null,
  file_id text not null default '',
  file_name text not null default '',
  file_hash text not null default '',
  created_at timestamptz not null default now()
);
create unique index entries_one_file on public.entries (file_hash) where file_hash <> '';

create function public.is_admin() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->>'email','') = 'admin@dispatch.example.com' $$;
create function public.is_member() returns boolean language sql stable as
$$ select public.is_admin() or coalesce(auth.jwt()->>'email','') = 'staff@dispatch.example.com' $$;

alter table public.entries enable row level security;
grant select, insert, update, delete on public.entries to authenticated;
create policy "view" on public.entries for select to authenticated using (public.is_member());
create policy "add" on public.entries for insert to authenticated with check (public.is_member());
create policy "edit" on public.entries for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "remove" on public.entries for delete to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('documents','documents',false,33554432,
  array['application/pdf','image/png','image/jpeg','image/gif','image/webp']);
create policy "view docs" on storage.objects for select to authenticated
  using (bucket_id = 'documents' and public.is_member());
create policy "add docs" on storage.objects for insert to authenticated
  with check (bucket_id = 'documents' and public.is_member());
