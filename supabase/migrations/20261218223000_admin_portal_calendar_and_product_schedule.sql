alter table public.products
  add column if not exists available_until date;

alter table public.orders
  add column if not exists order_origin text not null default 'online';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'orders_order_origin_check'
      and conrelid = 'public.orders'::regclass
  ) then
    alter table public.orders
      add constraint orders_order_origin_check
      check (order_origin in ('online', 'manual'));
  end if;
end;
$$;

drop policy if exists "admin insert orders" on public.orders;
create policy "admin insert orders"
on public.orders
for insert
to authenticated
with check (public.has_role(auth.uid(), 'admin'));

create or replace function public.bnt_brasilia_today()
returns date
language sql
stable
set search_path = public
as $$
  select (now() at time zone 'America/Sao_Paulo')::date;
$$;

drop policy if exists "public read active" on public.products;
create policy "public read active"
on public.products
for select
to anon, authenticated
using (
  active or public.has_role(auth.uid(), 'admin')
);

create or replace function public.enforce_order_origin_and_product_dates()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  product_id_text text;
  product_active boolean;
  product_until date;
begin
  if new.order_origin = 'manual' then
    if not public.has_role(auth.uid(), 'admin') then
      raise exception 'Somente administradores podem registrar pedidos manuais.';
    end if;
    return new;
  end if;

  if jsonb_typeof(new.items) = 'array' then
    for line in select value from jsonb_array_elements(new.items) as item(value)
    loop
      product_id_text := line ->> 'productId';
      if product_id_text is null or product_id_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        continue;
      end if;

      select active, available_until
        into product_active, product_until
        from public.products
        where id = product_id_text::uuid;

      if found and (not product_active or (product_until is not null and product_until <= public.bnt_brasilia_today())) then
        raise exception 'O produto % não está mais disponível no cardápio.', coalesce(line ->> 'name', product_id_text);
      end if;
    end loop;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_order_origin_and_product_dates() from public, anon, authenticated;

drop trigger if exists enforce_order_origin_and_product_dates on public.orders;
create trigger enforce_order_origin_and_product_dates
before insert on public.orders
for each row execute function public.enforce_order_origin_and_product_dates();
