-- Migration: Add provinces lookup table for Zambia demographics

CREATE TABLE IF NOT EXISTS public.provinces (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.provinces ENABLE ROW LEVEL SECURITY;

INSERT INTO public.provinces (name, sort_order) VALUES
  ('Central Province', 10),
  ('Copperbelt Province', 20),
  ('Eastern Province', 30),
  ('Luapula Province', 40),
  ('Lusaka Province', 50),
  ('Muchinga Province', 60),
  ('Northern Province', 70),
  ('North-Western Province', 80),
  ('Southern Province', 90),
  ('Western Province', 100)
ON CONFLICT (name) DO NOTHING;

CREATE POLICY "Provinces are viewable by everyone"
  ON public.provinces
  FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage provinces"
  ON public.provinces
  FOR ALL
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
