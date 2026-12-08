create table public.unit_date_blocks (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null check (unit_id in ('bistro', 'padaria')),
  blocked_date date not null,
  reason text not null default '' check (char_length(reason) <= 160),
  created_by uuid not null default auth.uid() references auth.users(id),
  created_at timestamptz not null default now(),
  unique (unit_id, blocked_date)
);

revoke all on public.unit_date_blocks from public, anon, authenticated;
grant select, insert, delete on public.unit_date_blocks to authenticated;
alter table public.unit_date_blocks enable row level security;

create policy "admins manage blocked dates read"
on public.unit_date_blocks for select to authenticated
using (public.has_role(auth.uid(), 'admin'));

create policy "admins manage blocked dates insert"
on public.unit_date_blocks for insert to authenticated
with check (public.has_role(auth.uid(), 'admin'));

create policy "admins manage blocked dates delete"
on public.unit_date_blocks for delete to authenticated
using (public.has_role(auth.uid(), 'admin'));

create or replace function public.get_unit_date_blocks(_unit_id text, _from date, _to date)
returns table (blocked_date date)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if _unit_id is null or _unit_id not in ('bistro', 'padaria') or _from is null or _to is null or _to < _from or _to > _from + 366 then
    raise exception 'Unidade ou período inválido.' using errcode = '22023';
  end if;

  return query
  select block.blocked_date
  from public.unit_date_blocks as block
  where block.unit_id = _unit_id
    and block.blocked_date between _from and _to
  order by block.blocked_date;
end;
$$;

revoke all on function public.get_unit_date_blocks(text, date, date) from public;
grant execute on function public.get_unit_date_blocks(text, date, date) to anon, authenticated;

create or replace function public.reject_order_on_blocked_date()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  unit_key text;
begin
  if tg_op = 'UPDATE'
    and new.desired_date is not distinct from old.desired_date
    and new.pickup_location is not distinct from old.pickup_location then
    return new;
  end if;

  if new.desired_date is null or new.pickup_location is null then
    return new;
  end if;

  unit_key := case new.pickup_location
    when 'Bistrô em Itaúna' then 'bistro'
    when 'Padaria do Miguel (da Torre)' then 'padaria'
    else null
  end;

  if unit_key is null then
    raise exception 'Unidade de retirada inválida.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.unit_date_blocks
    where unit_id = unit_key and blocked_date = new.desired_date
  ) then
    raise exception 'A data selecionada está bloqueada para esta unidade.' using errcode = '23514';
  end if;

  return new;
end;
$$;

revoke execute on function public.reject_order_on_blocked_date() from public, anon, authenticated;
create trigger orders_reject_blocked_date
before insert or update on public.orders
for each row execute function public.reject_order_on_blocked_date();
