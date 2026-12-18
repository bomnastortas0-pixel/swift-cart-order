alter type public.app_role add value if not exists 'manager';
alter type public.app_role add value if not exists 'employee';

create policy "admins read team profiles"
on public.profiles for select to authenticated
using (public.has_role(auth.uid(), 'admin'));

create policy "admins read team roles"
on public.user_roles for select to authenticated
using (public.has_role(auth.uid(), 'admin'));

revoke insert, update, delete on public.user_roles from authenticated;

create table public.team_role_history (
  id uuid primary key default gen_random_uuid(),
  subject_user_id uuid not null references auth.users(id) on delete cascade,
  old_role text,
  new_role text not null check (new_role in ('admin', 'manager', 'employee', 'none')),
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now()
);

revoke all on public.team_role_history from public, anon, authenticated;
grant select on public.team_role_history to authenticated;
grant all on public.team_role_history to service_role;
alter table public.team_role_history enable row level security;

create policy "admins read team role history"
on public.team_role_history for select to authenticated
using (public.has_role(auth.uid(), 'admin'));

create or replace function public.has_team_access(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = _user_id
      and role::text in ('admin', 'manager', 'employee')
  );
$$;

revoke all on function public.has_team_access(uuid) from public, anon;
grant execute on function public.has_team_access(uuid) to authenticated;

create or replace function public.set_team_role(_user_id uuid, _role text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  old_team_role text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Apenas administradores podem gerenciar a equipe.' using errcode = '42501';
  end if;

  if _user_id is null or _role not in ('admin', 'manager', 'employee', 'none') then
    raise exception 'Usuário ou função inválida.' using errcode = '22023';
  end if;

  if _user_id = auth.uid() and _role <> 'admin'
     and (select count(*) from public.user_roles where role::text = 'admin') <= 1 then
    raise exception 'Não é possível remover o acesso da última administradora.' using errcode = '42501';
  end if;

  if not exists (select 1 from auth.users where id = _user_id)
     or not exists (select 1 from public.profiles where id = _user_id) then
    raise exception 'A pessoa precisa criar uma conta antes de receber uma função.' using errcode = '22023';
  end if;

  select string_agg(role::text, ', ' order by role::text)
  into old_team_role
  from public.user_roles
  where user_id = _user_id and role::text in ('admin', 'manager', 'employee');

  if coalesce(old_team_role, 'none') = _role then
    return jsonb_build_object('user_id', _user_id, 'role', _role, 'changed', false);
  end if;

  delete from public.user_roles
  where user_id = _user_id and role::text in ('admin', 'manager', 'employee');

  if _role <> 'none' then
    insert into public.user_roles (user_id, role)
    values (_user_id, _role::public.app_role)
    on conflict (user_id, role) do nothing;
  end if;

  insert into public.team_role_history (subject_user_id, old_role, new_role, changed_by)
  values (_user_id, old_team_role, _role, auth.uid());

  return jsonb_build_object('user_id', _user_id, 'role', _role, 'changed', true);
end;
$$;

revoke all on function public.set_team_role(uuid, text) from public, anon;
grant execute on function public.set_team_role(uuid, text) to authenticated;

create or replace function public.get_production_orders(_limit integer default 200)
returns table (
  id uuid,
  order_number bigint,
  items jsonb,
  desired_date date,
  desired_time text,
  pickup_location text,
  customer_name text,
  customer_phone text,
  customer_landline text,
  status text,
  notes text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.has_team_access(auth.uid()) then
    raise exception 'Acesso restrito à equipe.' using errcode = '42501';
  end if;

  return query
  select
    o.id,
    o.order_number,
    coalesce(
      (select jsonb_agg(item.value - 'cash' - 'card' - 'price' - 'unit_price')
       from jsonb_array_elements(o.items) as item(value)),
      '[]'::jsonb
    ),
    o.desired_date,
    o.desired_time,
    o.pickup_location,
    o.customer_name,
    o.customer_phone,
    o.customer_landline,
    o.status,
    o.notes,
    o.created_at
  from public.orders as o
  where o.status in ('confirmado', 'em produção', 'pronto para retirada')
  order by o.desired_date nulls last, o.desired_time nulls last, o.created_at
  limit greatest(1, least(coalesce(_limit, 200), 200));
end;
$$;

revoke all on function public.get_production_orders(integer) from public, anon;
grant execute on function public.get_production_orders(integer) to authenticated;

create or replace function public.set_production_order_status(_order_id uuid, _status text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_status text;
  actor_role text;
begin
  if auth.uid() is null or not public.has_team_access(auth.uid()) then
    raise exception 'Acesso restrito à equipe.' using errcode = '42501';
  end if;

  if _order_id is null or _status not in ('em produção', 'pronto para retirada', 'retirado/concluído') then
    raise exception 'Etapa de produção inválida.' using errcode = '22023';
  end if;

  select role::text
  into actor_role
  from public.user_roles
  where user_id = auth.uid()
    and role::text in ('admin', 'manager', 'employee')
  order by case role::text when 'admin' then 1 when 'manager' then 2 else 3 end
  limit 1;

  select status
  into current_status
  from public.orders
  where id = _order_id
  for update;

  if not found then
    raise exception 'Pedido não encontrado.' using errcode = 'P0002';
  end if;

  if current_status = _status then
    return jsonb_build_object('order_id', _order_id, 'status', _status, 'changed', false);
  end if;

  if current_status not in ('confirmado', 'em produção', 'pronto para retirada') then
    raise exception 'Este pedido não está na fila de produção.' using errcode = '22023';
  end if;

  if actor_role = 'employee' and not (
    (current_status = 'confirmado' and _status = 'em produção') or
    (current_status = 'em produção' and _status = 'pronto para retirada') or
    (current_status = 'pronto para retirada' and _status = 'retirado/concluído')
  ) then
    raise exception 'Funcionários só podem avançar o pedido para a próxima etapa.' using errcode = '42501';
  end if;

  update public.orders set status = _status where id = _order_id;
  return jsonb_build_object('order_id', _order_id, 'status', _status, 'changed', true);
end;
$$;

revoke all on function public.set_production_order_status(uuid, text) from public, anon;
grant execute on function public.set_production_order_status(uuid, text) to authenticated;
