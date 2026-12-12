-- Roots: where signed-in people keep their trees.
--
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again; nothing is dropped.

create table if not exists public.trees (
  -- The same id the app uses for the tree, so a tree keeps its id everywhere.
  id text primary key,
  owner_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  name text not null,
  -- Shared with everyone as a template. Set by the templates feature.
  is_template boolean not null default false,
  thought_count integer not null default 0,
  updated_at timestamptz not null default now(),
  -- The tree in the same format as a downloaded tree file.
  tree_json text not null,
  -- Anyone can sign in, so a tree has a ceiling (about 2 MB of text).
  constraint trees_json_size check (char_length(tree_json) <= 2000000),
  constraint trees_name_size check (char_length(name) <= 200)
);

create index if not exists trees_owner_updated_idx
  on public.trees (owner_id, updated_at desc);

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
