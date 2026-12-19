-- Atualiza o checkout do catálogo: o celular continua obrigatório e o telefone fixo passa a ser opcional.
create or replace function public.create_order_from_catalog(
  _lines jsonb,
  _payment text,
  _desired_date date,
  _desired_time text,
  _pickup_location text,
  _customer_name text,
  _customer_phone text,
  _customer_landline text,
  _notes text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  line jsonb;
  detail jsonb;
  details jsonb;
  product_row public.products%rowtype;
  selected_variant jsonb;
  product_id uuid;
  quantity integer;
  color_count integer;
  color_surcharge numeric(10, 2);
  beverage_choice text;
  beverage_bottle_count integer := 0;
  beverage_surcharge numeric(10, 2) := 0;
  item_cash numeric(10, 2);
  item_card numeric(10, 2);
  item_price numeric(10, 2);
  order_total numeric(10, 2) := 0;
  max_lead_days integer := 0;
  normalized_items jsonb := '[]'::jsonb;
  created_order record;
begin
  if auth.uid() is null then
    raise exception 'Entre na sua conta para registrar o pedido.' using errcode = '42501';
  end if;

  if _payment is null or _payment not in ('cash', 'card') then
    raise exception 'Forma de pagamento inválida.' using errcode = '22023';
  end if;
  if _desired_date is null or _desired_time is null or _desired_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then
    raise exception 'Informe uma data e horário válidos para retirada.' using errcode = '22023';
  end if;
  if _pickup_location is null or _pickup_location not in ('Bistrô em Itaúna', 'Padaria do Miguel (da Torre)') then
    raise exception 'Selecione uma unidade válida para retirada.' using errcode = '22023';
  end if;
  if length(btrim(coalesce(_customer_name, ''))) < 2
    or length(btrim(coalesce(_customer_phone, ''))) < 8
    or (length(btrim(coalesce(_customer_landline, ''))) > 0 and length(btrim(_customer_landline)) < 8) then
    raise exception 'Informe nome e celular válidos; telefone fixo é opcional.' using errcode = '22023';
  end if;
  if length(coalesce(_notes, '')) > 500 then
    raise exception 'As observações ultrapassam o limite permitido.' using errcode = '22023';
  end if;
  if jsonb_typeof(_lines) is distinct from 'array' then
    raise exception 'Itens do pedido inválidos.' using errcode = '22023';
  end if;
  if jsonb_array_length(_lines) < 1 or jsonb_array_length(_lines) > 50 then
    raise exception 'O pedido precisa conter entre 1 e 50 itens.' using errcode = '22023';
  end if;

  for line in select value from jsonb_array_elements(_lines) as input(value) loop
    if jsonb_typeof(line) is distinct from 'object' then
      raise exception 'Item do pedido inválido.' using errcode = '22023';
    end if;
    if coalesce(line->>'qty', '') !~ '^[1-9][0-9]?$' then
      raise exception 'Quantidade inválida.' using errcode = '22023';
    end if;
    quantity := (line->>'qty')::integer;
    if quantity > 99 then
      raise exception 'A quantidade máxima por item é 99.' using errcode = '22023';
    end if;
    if coalesce(line->>'product_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Atualize o carrinho para usar os produtos atuais.' using errcode = '22023';
    end if;
    product_id := (line->>'product_id')::uuid;

    select * into product_row
    from public.products
    where id = product_id and active = true;
    if not found then
      raise exception 'Um produto do carrinho não está mais disponível.' using errcode = '22023';
    end if;

    select value into selected_variant
    from jsonb_array_elements(product_row.variants) as variants(value)
    where value->>'id' = line->>'variant_id'
    limit 1;
    if selected_variant is null then
      raise exception 'Uma opção do carrinho foi alterada. Atualize o produto e tente novamente.' using errcode = '22023';
    end if;

    item_cash := nullif(selected_variant->>'cash', '')::numeric;
    item_card := nullif(selected_variant->>'card', '')::numeric;
    if item_cash is null or item_cash < 0 or (item_card is not null and item_card < 0) then
      raise exception 'Preço de catálogo inválido; solicite revisão da equipe.' using errcode = '22023';
    end if;

    color_surcharge := 0;
    if product_row.builder = 'color' then
      if coalesce(line->>'color_count', '') !~ '^[12]$' then
        raise exception 'Escolha uma ou duas cores para a torta colorida.' using errcode = '22023';
      end if;
      color_count := (line->>'color_count')::integer;
      if color_count = 2 then
        color_surcharge := 5;
      end if;
    elsif line ? 'color_count' then
      raise exception 'Personalização de cores inválida para este produto.' using errcode = '22023';
    end if;

    beverage_choice := null;
    beverage_bottle_count := case product_row.slug
      when 'kit-0' then 1
      when 'kit-1' then 2
      when 'kit-2' then 4
      when 'kit-escola' then 1
      else 0
    end;
    beverage_surcharge := 0;
    if beverage_bottle_count > 0 then
      beverage_choice := line->>'beverage_choice';
      if beverage_choice is null then
        raise exception 'Escolha o refrigerante do kit.' using errcode = '22023';
      end if;
      beverage_surcharge := case beverage_choice
        when 'Sukita' then 0
        when 'Coca-Cola' then 7
        when 'Mineirinho' then 5
        when 'Guaraná Antarctica' then 5
        when 'Pepsi' then 5
        else null
      end;
      if beverage_surcharge is null then
        raise exception 'Escolha de refrigerante inválida.' using errcode = '22023';
      end if;
      beverage_surcharge := beverage_surcharge * beverage_bottle_count;
    elsif line ? 'beverage_choice' then
      raise exception 'Escolha de refrigerante inválida para este produto.' using errcode = '22023';
    end if;

    item_cash := item_cash + color_surcharge + beverage_surcharge;
    item_card := item_card + color_surcharge + beverage_surcharge;
    if _payment = 'card' and item_card is null then
      raise exception 'Este produto não tem preço de cartão publicado; selecione Pix / Dinheiro.' using errcode = '22023';
    end if;
    item_price := case when _payment = 'cash' then item_cash else item_card end;
    order_total := order_total + (item_price * quantity);
    max_lead_days := greatest(max_lead_days, product_row.lead_days);

    details := coalesce(line->'details', '[]'::jsonb);
    if jsonb_typeof(details) is distinct from 'array' then
      raise exception 'Detalhes de personalização inválidos.' using errcode = '22023';
    end if;
    if jsonb_array_length(details) > 20 then
      raise exception 'Há detalhes demais neste item.' using errcode = '22023';
    end if;
    for detail in select value from jsonb_array_elements(details) as detail_values(value) loop
      if jsonb_typeof(detail) is distinct from 'string' or length(detail #>> '{}') > 500 then
        raise exception 'Um detalhe do item é inválido ou longo demais.' using errcode = '22023';
      end if;
    end loop;
    if beverage_choice is not null then
      details := details || jsonb_build_array(format(
        'Refrigerante: %s (%s %s no kit)',
        beverage_choice,
        beverage_bottle_count,
        case when beverage_bottle_count = 1 then 'garrafa' else 'garrafas' end
      ));
    end if;

    normalized_items := normalized_items || jsonb_build_array(jsonb_build_object(
      'key', gen_random_uuid()::text,
      'productId', product_row.id::text,
      'variantId', selected_variant->>'id',
      'colorCount', case when product_row.builder = 'color' then color_count else null end,
      'beverageChoice', beverage_choice,
      'name', product_row.name,
      'details', details,
      'cash', item_cash,
      'card', item_card,
      'qty', quantity,
      'leadDays', product_row.lead_days
    ));
  end loop;

  if _desired_date < (now() at time zone 'America/Sao_Paulo')::date + max_lead_days then
    raise exception 'A data escolhida não respeita a antecedência mínima dos produtos.' using errcode = '22023';
  end if;

  insert into public.orders (
    user_id, items, total, payment, desired_date, desired_time, pickup_location,
    customer_name, customer_phone, customer_landline, notes
  ) values (
    auth.uid(), normalized_items, order_total,
    case when _payment = 'cash' then 'Pix / Dinheiro' else 'Cartão' end,
    _desired_date, _desired_time, _pickup_location,
    btrim(_customer_name), btrim(_customer_phone), nullif(btrim(coalesce(_customer_landline, '')), ''), nullif(btrim(coalesce(_notes, '')), '')
  ) returning id, order_number into created_order;

  return jsonb_build_object(
    'order_id', created_order.id,
    'order_number', created_order.order_number,
    'total', order_total,
    'items', normalized_items
  );
end;
$$;

revoke all on function public.create_order_from_catalog(jsonb, text, date, text, text, text, text, text, text) from public, anon;
grant execute on function public.create_order_from_catalog(jsonb, text, date, text, text, text, text, text, text) to authenticated;
