CREATE TABLE public.location_hours (
  id text PRIMARY KEY,
  open_time text NOT NULL DEFAULT '08:00',
  close_time text NOT NULL DEFAULT '18:00',
  note text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.location_hours TO anon;
GRANT SELECT, INSERT, UPDATE ON public.location_hours TO authenticated;
GRANT ALL ON public.location_hours TO service_role;
ALTER TABLE public.location_hours ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read hours" ON public.location_hours FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin insert hours" ON public.location_hours FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admin update hours" ON public.location_hours FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.location_hours (id, open_time, close_time) VALUES ('bistro','08:00','18:00'),('padaria','08:00','18:00');