drop policy "public read active" on public.products;
create policy "anon read active" on public.products for select to anon using (active);
create policy "auth read" on public.products for select to authenticated using (active or public.has_role(auth.uid(), 'admin'));
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;