create sequence public.order_number_seq start with 1;

alter table public.orders add column order_number bigint;

with numbered as (
  select id, nextval('public.order_number_seq') as number
  from public.orders
  order by created_at, id
)
update public.orders as target
set order_number = numbered.number
from numbered
where target.id = numbered.id;

alter table public.orders
  alter column order_number set default nextval('public.order_number_seq'),
  alter column order_number set not null,
  add constraint orders_order_number_unique unique (order_number);

grant usage on sequence public.order_number_seq to authenticated;

update public.orders
set status = case status
  when 'novo' then 'recebido'
  when 'pronto' then 'pronto para retirada'
  when 'entregue' then 'retirado/concluído'
  else status
end;

alter table public.orders alter column status set default 'recebido';

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);

insert into public.order_status_history (order_id, status, changed_by, changed_at)
select id, status, null, created_at from public.orders;

create or replace function public.log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  elsif old.status is distinct from new.status then
    insert into public.order_status_history (order_id, status, changed_by)
    values (new.id, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_status_history_after_change
after insert or update of status on public.orders
for each row execute function public.log_order_status_change();

revoke execute on function public.log_order_status_change() from public, anon, authenticated;

grant select on public.order_status_history to authenticated;
alter table public.order_status_history enable row level security;

create policy "customers read own order status history"
on public.order_status_history for select to authenticated
using (
  exists (
    select 1 from public.orders
    where orders.id = order_status_history.order_id
      and orders.user_id = auth.uid()
  )
);

create policy "admins read order status history"
on public.order_status_history for select to authenticated
using (public.has_role(auth.uid(), 'admin'));
