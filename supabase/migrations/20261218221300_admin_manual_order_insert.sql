create policy "admin insert orders"
on public.orders
for insert
to authenticated
with check (public.has_role(auth.uid(), 'admin'));
