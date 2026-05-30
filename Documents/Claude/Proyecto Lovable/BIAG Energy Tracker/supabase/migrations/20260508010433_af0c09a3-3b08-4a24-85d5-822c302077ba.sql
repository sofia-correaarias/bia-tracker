
CREATE TABLE public.liquidaciones (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  grupo TEXT NOT NULL DEFAULT 'La Ceiba',
  promotor TEXT NOT NULL DEFAULT 'Evolti',
  concepto TEXT NOT NULL DEFAULT 'Energía',
  fecha DATE NOT NULL,
  mes_base DATE NOT NULL,
  ipp_base NUMERIC NOT NULL,
  ipp_facturacion NUMERIC NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'Generación',
  cantidad_kwh NUMERIC NOT NULL,
  tarifa_base NUMERIC NOT NULL,
  generacion_real_kwh NUMERIC,
  estado TEXT NOT NULL DEFAULT 'Proyectado',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.liquidaciones ENABLE ROW LEVEL SECURITY;

-- Public app (no auth yet) — allow all reads & writes from anon for demo
CREATE POLICY "Anyone can view liquidaciones" ON public.liquidaciones FOR SELECT USING (true);
CREATE POLICY "Anyone can insert liquidaciones" ON public.liquidaciones FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update liquidaciones" ON public.liquidaciones FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete liquidaciones" ON public.liquidaciones FOR DELETE USING (true);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_liquidaciones_updated_at
BEFORE UPDATE ON public.liquidaciones
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_liquidaciones_fecha ON public.liquidaciones(fecha);
CREATE INDEX idx_liquidaciones_estado ON public.liquidaciones(estado);
