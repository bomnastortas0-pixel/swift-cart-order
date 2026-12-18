create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  unit text not null check (length(btrim(unit)) between 1 and 20),
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.inventory_balances (
  item_id uuid not null references public.inventory_items(id) on delete restrict,
  unit_id text not null check (unit_id in ('bistro', 'padaria')),
  quantity numeric(12,3) not null default 0,
  minimum_quantity numeric(12,3) not null default 0 check (minimum_quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (item_id, unit_id)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.inventory_items(id) on delete restrict,
  unit_id text not null check (unit_id in ('bistro', 'padaria')),
  movement_type text not null check (movement_type in ('entry', 'exit')),
  quantity numeric(12,3) not null check (quantity > 0),
  delta numeric(12,3) not null,
  note text not null default '' check (length(note) <= 500),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint inventory_movement_delta_matches_type check (
    (movement_type = 'entry' and delta = quantity) or
    (movement_type = 'exit' and delta = -quantity)
  )
);

create index inventory_balances_alert_idx on public.inventory_balances (unit_id, quantity, minimum_quantity);
create index inventory_movements_recent_idx on public.inventory_movements (created_at desc);
create index inventory_movements_item_idx on public.inventory_movements (item_id, created_at desc);

alter table public.inventory_items enable row level security;
alter table public.inventory_balances enable row level security;
alter table public.inventory_movements enable row level security;

revoke all on public.inventory_items, public.inventory_balances, public.inventory_movements from anon, authenticated;
grant select on public.inventory_items, public.inventory_balances, public.inventory_movements to authenticated;
grant all on public.inventory_items, public.inventory_balances, public.inventory_movements to service_role;

create policy "team reads inventory items"
on public.inventory_items for select to authenticated
using (public.has_team_access(auth.uid()));

create policy "team reads inventory balances"
on public.inventory_balances for select to authenticated
using (public.has_team_access(auth.uid()));

create policy "team reads inventory movements"
on public.inventory_movements for select to authenticated
using (public.has_team_access(auth.uid()));

create or replace function public.save_inventory_item(
  _item_id uuid,
  _name text,
  _unit text,
  _is_active boolean,
  _minimum_bistro numeric,
  _minimum_padaria numeric
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  saved_id uuid;
begin
  if auth.uid() is null or not exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role::text in ('admin', 'manager')
  ) then
    raise exception 'Somente administradores e gerentes podem cadastrar itens de estoque.' using errcode = '42501';
  end if;
  if length(btrim(coalesce(_name, ''))) not between 1 and 120
     or length(btrim(coalesce(_unit, ''))) not between 1 and 20
     or coalesce(_minimum_bistro, -1) < 0
     or coalesce(_minimum_padaria, -1) < 0 then
    raise exception 'Confira nome, unidade e limites mínimos do estoque.' using errcode = '22023';
  end if;

  if _item_id is null then
    insert into public.inventory_items (name, unit, is_active, created_by)
    values (btrim(_name), btrim(_unit), coalesce(_is_active, true), auth.uid())
    returning id into saved_id;
    insert into public.inventory_balances (item_id, unit_id, minimum_quantity)
    values (saved_id, 'bistro', _minimum_bistro), (saved_id, 'padaria', _minimum_padaria);
  else
    update public.inventory_items
    set name = btrim(_name), unit = btrim(_unit), is_active = coalesce(_is_active, true), updated_at = now()
    where id = _item_id
    returning id into saved_id;
    if saved_id is null then
      raise exception 'Item de estoque não encontrado.' using errcode = 'P0002';
    end if;
    update public.inventory_balances
    set minimum_quantity = case unit_id when 'bistro' then _minimum_bistro else _minimum_padaria end,
        updated_at = now()
    where item_id = saved_id;
  end if;
  return saved_id;
end;
$$;

revoke all on function public.save_inventory_item(uuid, text, text, boolean, numeric, numeric) from public, anon;
grant execute on function public.save_inventory_item(uuid, text, text, boolean, numeric, numeric) to authenticated;

create or replace function public.record_inventory_movement(
  _item_id uuid,
  _unit_id text,
  _movement_type text,
  _quantity numeric,
  _note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_quantity numeric(12,3);
  delta_value numeric(12,3);
begin
  if auth.uid() is null or not exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role::text in ('admin', 'manager')
  ) then
    raise exception 'Somente administradores e gerentes podem registrar movimentações.' using errcode = '42501';
  end if;
  if _item_id is null or _unit_id not in ('bistro', 'padaria')
     or _movement_type not in ('entry', 'exit')
     or _quantity is null or _quantity <= 0 or _quantity > 1000000
     or length(coalesce(_note, '')) > 500 then
    raise exception 'Movimentação inválida; confira tipo, unidade, quantidade e observação.' using errcode = '22023';
  end if;

  delta_value := case when _movement_type = 'entry' then _quantity else -_quantity end;
  update public.inventory_balances
  set quantity = quantity + delta_value, updated_at = now()
  where item_id = _item_id and unit_id = _unit_id
  returning quantity into new_quantity;
  if not found then
    raise exception 'Saldo não encontrado para esse item e unidade.' using errcode = 'P0002';
  end if;

  insert into public.inventory_movements (item_id, unit_id, movement_type, quantity, delta, note, created_by)
  values (_item_id, _unit_id, _movement_type, _quantity, delta_value, btrim(coalesce(_note, '')), auth.uid());

  return jsonb_build_object('item_id', _item_id, 'unit_id', _unit_id, 'quantity', new_quantity, 'delta', delta_value);
end;
$$;

revoke all on function public.record_inventory_movement(uuid, text, text, numeric, text) from public, anon;
grant execute on function public.record_inventory_movement(uuid, text, text, numeric, text) to authenticated;
