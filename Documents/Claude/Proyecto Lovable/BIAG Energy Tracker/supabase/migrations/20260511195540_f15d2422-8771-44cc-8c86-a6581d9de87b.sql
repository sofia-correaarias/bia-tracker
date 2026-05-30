CREATE TABLE public.costos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fecha date NOT NULL UNIQUE,
  grupo text NOT NULL DEFAULT 'La Ceiba',
  promotor text NOT NULL DEFAULT 'El Trejo',
  costo_representacion numeric NOT NULL DEFAULT 0,
  arranque_parada numeric NOT NULL DEFAULT 0,
  consumo_propio numeric NOT NULL DEFAULT 0,
  cnd_sic numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.costos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view costos" ON public.costos FOR SELECT USING (true);
CREATE POLICY "Anyone can insert costos" ON public.costos FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update costos" ON public.costos FOR UPDATE USING (true);
CREATE POLICY "Anyone can delete costos" ON public.costos FOR DELETE USING (true);

CREATE TRIGGER update_costos_updated_at
BEFORE UPDATE ON public.costos
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.costos (fecha)
SELECT DISTINCT fecha FROM public.liquidaciones
ORDER BY fecha;