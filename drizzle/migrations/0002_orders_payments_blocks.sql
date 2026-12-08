ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS landline text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_landline text;
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_number integer NOT NULL DEFAULT nextval('public.order_number_seq');
ALTER TABLE public.home_items ADD COLUMN IF NOT EXISTS unit_id text, ADD COLUMN IF NOT EXISTS starts_at timestamptz, ADD COLUMN IF NOT EXISTS ends_at timestamptz;

CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read status history" ON public.order_status_history FOR SELECT TO authenticated
USING (public.has_role(auth.uid(),'admin') OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.log_order_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_status_history(order_id, status) VALUES (NEW.id, NEW.status);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_status_log AFTER INSERT OR UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.log_order_status();

CREATE TABLE public.order_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  method text NOT NULL,
  reference text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.order_payments TO authenticated;
GRANT ALL ON public.order_payments TO service_role;
ALTER TABLE public.order_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin payments" ON public.order_payments FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.unit_date_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id text NOT NULL,
  blocked_date date NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unit_id, blocked_date)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.unit_date_blocks TO authenticated;
GRANT ALL ON public.unit_date_blocks TO service_role;
ALTER TABLE public.unit_date_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin blocks" ON public.unit_date_blocks FOR ALL TO authenticated
USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE OR REPLACE FUNCTION public.get_unit_date_blocks(_unit_id text, _from date, _to date)
RETURNS TABLE(blocked_date date) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.blocked_date FROM public.unit_date_blocks b WHERE b.unit_id = _unit_id AND b.blocked_date BETWEEN _from AND _to;
$$;
GRANT EXECUTE ON FUNCTION public.get_unit_date_blocks(text, date, date) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.create_order_from_catalog(
  _lines jsonb, _payment text, _desired_date date, _desired_time text, _pickup_location text,
  _customer_name text, _customer_phone text, _customer_landline text, _notes text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _line jsonb; _p record; _v jsonb; _price numeric; _qty int;
  _items jsonb := '[]'::jsonb; _total numeric := 0; _o record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  IF public.phone_blocked(_customer_phone) THEN RAISE EXCEPTION 'cliente bloqueado'; END IF;
  FOR _line IN SELECT * FROM jsonb_array_elements(_lines) LOOP
    SELECT * INTO _p FROM public.products WHERE id = (_line->>'product_id')::uuid AND active;
    IF NOT FOUND THEN RAISE EXCEPTION 'produto indisponível'; END IF;
    SELECT v INTO _v FROM jsonb_array_elements(_p.variants) v WHERE v->>'id' = _line->>'variant_id';
    IF _v IS NULL THEN RAISE EXCEPTION 'opção indisponível'; END IF;
    _qty := greatest(1, least(99, coalesce((_line->>'qty')::int, 1)));
    _price := CASE WHEN _payment IN ('card','debito') THEN (_v->>'card')::numeric ELSE (_v->>'cash')::numeric END;
    IF _p.builder = 'color' AND coalesce((_line->>'color_count')::int, 3) >= 3 THEN _price := _price + 5; END IF;
    _total := _total + _price * _qty;
    _items := _items || jsonb_build_object('productId', _p.id, 'variantId', _v->>'id', 'name', _p.name,
      'variant', _v->>'label', 'qty', _qty, 'cash', _price, 'card', _price, 'details', _line->'details');
  END LOOP;
  INSERT INTO public.orders(user_id, items, total, payment, desired_date, desired_time, pickup_location,
    customer_name, customer_phone, customer_landline, notes)
  VALUES (_uid, _items, _total, _payment, _desired_date, _desired_time, _pickup_location,
    left(_customer_name,100), left(_customer_phone,30), left(_customer_landline,30), left(_notes,1000))
  RETURNING order_number, total, items INTO _o;
  RETURN jsonb_build_object('order_number', _o.order_number, 'total', _o.total, 'items', _o.items);
END $$;
REVOKE EXECUTE ON FUNCTION public.create_order_from_catalog(jsonb,text,date,text,text,text,text,text,text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_order_from_catalog(jsonb,text,date,text,text,text,text,text,text) TO authenticated;