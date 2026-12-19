-- Permite que visitantes vejam somente conteúdo ativo; alterações exigem uma conta ADM.
alter table public.home_items enable row level security;

grant select on public.home_items to anon, authenticated;
grant insert, update, delete on public.home_items to authenticated;

drop policy if exists "home items public active read" on public.home_items;
create policy "home items public active read"
  on public.home_items
  for select
  to anon, authenticated
  using (active = true);

drop policy if exists "home items admin read all" on public.home_items;
create policy "home items admin read all"
  on public.home_items
  for select
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));

drop policy if exists "home items admin insert" on public.home_items;
create policy "home items admin insert"
  on public.home_items
  for insert
  to authenticated
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "home items admin update" on public.home_items;
create policy "home items admin update"
  on public.home_items
  for update
  to authenticated
  using (public.has_role(auth.uid(), 'admin'))
  with check (public.has_role(auth.uid(), 'admin'));

drop policy if exists "home items admin delete" on public.home_items;
create policy "home items admin delete"
  on public.home_items
  for delete
  to authenticated
  using (public.has_role(auth.uid(), 'admin'));
