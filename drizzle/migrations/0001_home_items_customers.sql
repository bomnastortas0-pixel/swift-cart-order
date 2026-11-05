CREATE TABLE public.home_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL DEFAULT 'foto',
  title text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  image_url text,
  sort integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.home_items TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.home_items TO authenticated;
GRANT ALL ON public.home_items TO service_role;
ALTER TABLE public.home_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read home" ON public.home_items FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin insert home" ON public.home_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update home" ON public.home_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin delete home" ON public.home_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.customers (
  phone text PRIMARY KEY,
  name text NOT NULL DEFAULT '',
  orders_count integer NOT NULL DEFAULT 0,
  last_order_at timestamptz,
  no_show boolean NOT NULL DEFAULT false,
  blocked boolean NOT NULL DEFAULT false,
  note text NOT NULL DEFAULT ''
);
GRANT SELECT, UPDATE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin read customers" ON public.customers FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update customers" ON public.customers FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.track_customer() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p text := regexp_replace(coalesce(NEW.customer_phone,''), '\D', '', 'g');
BEGIN
  IF length(p) < 8 THEN RETURN NEW; END IF;
  INSERT INTO public.customers(phone, name, orders_count, last_order_at)
  VALUES (p, coalesce(NEW.customer_name,''), 1, now())
  ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name, orders_count = customers.orders_count + 1, last_order_at = now();
  RETURN NEW;
END $$;
CREATE TRIGGER orders_track_customer AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.track_customer();

INSERT INTO public.customers(phone, name, orders_count, last_order_at)
SELECT regexp_replace(customer_phone, '\D', '', 'g'), max(coalesce(customer_name,'')), count(*), max(created_at)
FROM public.orders WHERE length(regexp_replace(coalesce(customer_phone,''), '\D', '', 'g')) >= 8
GROUP BY 1 ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.phone_blocked(_phone text) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((SELECT blocked FROM public.customers WHERE phone = regexp_replace(_phone, '\D', '', 'g')), false)
$$;
GRANT EXECUTE ON FUNCTION public.phone_blocked(text) TO anon, authenticated;