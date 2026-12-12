-- Roots: where signed-in people keep their trees, and the templates they share.
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again; nothing is dropped.

create table if not exists public.trees (
  -- The same id the app uses for the tree, so a tree keeps its id everywhere.
  id text primary key,
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null,
  -- A template is a copy of a tree that its owner shares with everyone. It is
  -- a row of its own, so the owner's tree stays private and keeps changing.
  is_template boolean not null default false,
  -- Who the template says it is by, for templates.
  author_name text not null default ''
    check (char_length(author_name) <= 60),
  thought_count integer not null default 0,
  updated_at timestamptz not null default now(),
  -- The tree in the same format as a downloaded tree file.
  tree_json text not null,
  -- Anyone can sign in, so a tree has a ceiling (about 2 MB of text).
  constraint trees_json_size check (char_length(tree_json) <= 2000000),
  constraint trees_name_size check (char_length(name) <= 200)
);

-- For a table made by an earlier version of this file.
alter table public.trees
  add column if not exists author_name text not null default ''
    check (char_length(author_name) <= 60);

-- A shared template always says who it is by.
alter table public.trees drop constraint if exists trees_template_author;
alter table public.trees
  add constraint trees_template_author
  check (not is_template or author_name <> '');

create index if not exists trees_owner_updated_idx
  on public.trees (owner_id, updated_at desc);

create index if not exists trees_templates_idx
  on public.trees (updated_at desc) where is_template;

alter table public.trees enable row level security;

-- Reading: your own trees, and templates, which everyone may see (signed in or not).
drop policy if exists "read own trees and templates" on public.trees;
create policy "read own trees and templates"
  on public.trees for select
  to anon, authenticated
  using (is_template or owner_id = (select auth.uid()));

-- Writing: only the owner, and only to rows that stay theirs.
drop policy if exists "add own trees" on public.trees;
create policy "add own trees"
  on public.trees for insert
  to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists "change own trees" on public.trees;
create policy "change own trees"
  on public.trees for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "delete own trees" on public.trees;
create policy "delete own trees"
  on public.trees for delete
  to authenticated
  using (owner_id = (select auth.uid()));

-- One account can share only so many templates, so the public list cannot be
-- filled by one person. Sharing a tree again replaces its template, and does
-- not count twice.
create or replace function public.limit_templates_per_owner()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.is_template and (
    select count(*)
    from public.trees
    where owner_id = new.owner_id and is_template and id <> new.id
  ) >= 20 then
    raise exception 'You can share up to 20 templates. Remove one first.';
  end if;
  return new;
end;
$$;

drop trigger if exists trees_limit_templates on public.trees;
create trigger trees_limit_templates
  before insert or update of is_template on public.trees
  for each row execute function public.limit_templates_per_owner();
