create table public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  amount numeric(10, 2) not null check (amount > 0),
  method text not null check (method in ('pix', 'dinheiro', 'debito', 'credito')),
  reference text not null default '',
  recorded_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now()
);

revoke all on public.order_payments from public, anon, authenticated;
grant select, insert on public.order_payments to authenticated;

alter table public.order_payments enable row level security;

create policy "admins read order payments"
on public.order_payments for select to authenticated
using (public.has_role(auth.uid(), 'admin'));

create policy "admins insert order payments"
on public.order_payments for insert to authenticated
with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.validate_order_payment_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  order_total numeric(10, 2);
  already_received numeric(10, 2);
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Somente administrador pode registrar recebimentos.' using errcode = '42501';
  end if;

  select total into order_total
  from public.orders
  where id = new.order_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado.' using errcode = '23503';
  end if;

  select coalesce(sum(amount), 0) into already_received
  from public.order_payments
  where order_id = new.order_id;

  if already_received + new.amount > order_total then
    raise exception 'O recebimento ultrapassa o valor total do pedido.' using errcode = '23514';
  end if;

  new.recorded_by := auth.uid();
  return new;
end;
$$;

revoke execute on function public.validate_order_payment_insert() from public, anon, authenticated;

create trigger order_payments_validate_before_insert
before insert on public.order_payments
for each row execute function public.validate_order_payment_insert();
