create type public.app_role as enum ('admin', 'user');
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (new.id, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'phone');
  if lower(new.email) = 'galfradik@hotmail.com' then
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end; $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

insert into public.user_roles (user_id, role)
select id, 'admin' from auth.users where lower(email) = 'galfradik@hotmail.com'
on conflict do nothing;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  category text not null,
  name text not null,
  description text not null default '',
  image_url text,
  lead_days int not null default 2,
  variants jsonb not null default '[]'::jsonb,
  flavors jsonb,
  builder text,
  items jsonb,
  sort int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read active" on public.products for select to anon, authenticated using (active or public.has_role(auth.uid(), 'admin'));
create policy "admin insert" on public.products for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "admin update" on public.products for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admin delete" on public.products for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

alter table public.orders add column pickup_location text, add column desired_time text,
  add column customer_name text, add column customer_phone text,
  add column status text not null default 'novo';
grant update on public.orders to authenticated;
create policy "admin select orders" on public.orders for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admin update orders" on public.orders for update to authenticated using (public.has_role(auth.uid(), 'admin'));

insert into public.products (slug,category,name,description,lead_days,variants,flavors,builder,items,sort) values
('torta-simples','tortas','Torta Modelo Simples','O tradicional, feito com carinho. Até 2 recheios, cobertura e frase grátis.',2,'[{"id":"p","label":"Pequena","cash":30,"card":30,"desc":"5 a 10 fatias · 14 cm"},{"id":"m","label":"Média","cash":55,"card":55,"desc":"10 a 20 fatias · 20 cm"},{"id":"g","label":"Grande","cash":85,"card":85,"desc":"20 a 30 fatias · 26 cm"},{"id":"q","label":"Quadrada","cash":95,"card":95,"desc":"25 a 35 fatias · 20 × 30 cm"}]'::jsonb,null,'simples',null,0),
('torta-color','tortas','Torta Modelo Color','Até 2 cores e 2 recheios. Cores que tornam seu momento especial.',2,'[{"id":"p","label":"Pequena","cash":40,"card":40,"desc":"5 a 10 fatias · 14 cm"},{"id":"m","label":"Média","cash":65,"card":65,"desc":"10 a 20 fatias · 20 cm"},{"id":"g","label":"Grande","cash":93,"card":93,"desc":"20 a 30 fatias · 26 cm"},{"id":"q","label":"Quadrada","cash":105,"card":105,"desc":"25 a 35 fatias · 20 × 30 cm"}]'::jsonb,null,'color',null,1),
('torta-salgada','tortas','Torta Salgada','Tradicional! Feita com frango e requeijão.',3,'[{"id":"r1","label":"Retangular 1","cash":70,"card":75,"desc":"10 a 25 fatias"},{"id":"r2","label":"Retangular 2","cash":110,"card":120,"desc":"30 a 40 fatias"},{"id":"r3","label":"Retangular 3","cash":180,"card":190,"desc":"60 a 80 fatias"}]'::jsonb,null,null,null,2),
('docinhos','docinhos','Docinhos de festa','Sabores variam conforme o dia e a disponibilidade.',3,'[{"id":"10","label":"10 docinhos","cash":15,"card":17},{"id":"20","label":"20 docinhos","cash":25,"card":27},{"id":"50","label":"50 docinhos","cash":60,"card":67},{"id":"100","label":"100 docinhos","cash":120,"card":130}]'::jsonb,'{"options":["Cajuzinho","Beijinho de coco","Brigadeiro","Amendoim","Morango","Leite ninho","Casadinho","Churros"],"max":4,"label":"Escolha até 4 sabores"}'::jsonb,null,null,3),
('salgadinhos','salgados','Salgadinhos (cento)','Congelados para fritar em casa ou já fritinhos.',2,'[{"id":"congelado","label":"Cento congelado","cash":30,"card":30},{"id":"frito","label":"Cento frito","cash":40,"card":40}]'::jsonb,null,null,null,4),
('pao-cachorro','paes','Pão de cachorro-quente','Macio, fresquinho, do jeito certo.',3,'[{"id":"m100","label":"100 mini","cash":55,"card":55},{"id":"m50","label":"50 mini","cash":28,"card":28},{"id":"100","label":"100 médios","cash":65,"card":65},{"id":"50","label":"50 médios","cash":33,"card":33}]'::jsonb,null,null,null,5),
('pao-hamburguer','paes','Pão de hambúrguer','Perfeito para o seu evento.',3,'[{"id":"100","label":"100 pães","cash":65,"card":65},{"id":"50","label":"50 pães","cash":33,"card":33},{"id":"m100","label":"100 mini","cash":55,"card":55},{"id":"m50","label":"50 mini","cash":28,"card":28}]'::jsonb,null,null,null,6),
('pao-metro','paes','Pão tipo A metro','50 cm com gergelim.',3,'[{"id":"50cm","label":"50 cm c/ gergelim","cash":12,"card":12}]'::jsonb,null,null,null,7),
('kit-0','kits','Kit Festa 0','Ideal para comemorações pequenas.',3,'[{"id":"kit","label":"Kit completo","cash":80,"card":80}]'::jsonb,null,null,'["1 torta pequena","60 salgados","10 docinhos","1 refrigerante 2L"]'::jsonb,8),
('kit-1','kits','Kit Festa 1','O queridinho das festas.',3,'[{"id":"kit","label":"Kit completo","cash":142,"card":142}]'::jsonb,null,null,'["1 torta média","120 salgados","20 docinhos","2 refrigerantes 2L"]'::jsonb,9),
('kit-2','kits','Kit Festa 2','Para receber muita gente.',3,'[{"id":"kit","label":"Kit completo","cash":270,"card":270}]'::jsonb,null,null,'["1 torta grande","240 salgados","40 docinhos","4 refrigerantes 2L"]'::jsonb,10),
('kit-basico','kits','Kit Básico','Torta + salgados, simples e certeiro.',3,'[{"id":"media","label":"Torta média + 200 salgados","cash":142,"card":142},{"id":"grande","label":"Torta grande + 150 salgados","cash":142,"card":142}]'::jsonb,null,null,null,11),
('kit-escola','kits','Kit Escola','Salgados pré-assados.',3,'[{"id":"kit","label":"Kit completo","cash":147,"card":147}]'::jsonb,null,null,'["1 torta média","20 empadinhas","20 croissants","50 mini italianinhos","1 refrigerante"]'::jsonb,12),
('kit-coffee','kits','Kit Coffee Break','Para reuniões e eventos.',3,'[{"id":"kit","label":"Kit completo","cash":280,"card":280}]'::jsonb,null,null,'["100 italianinhos","100 croissantzinhos","100 salgados","100 pães de queijo","100 mini sonhos"]'::jsonb,13);