
-- ===== plantas =====
CREATE TABLE public.plantas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  ubicacion TEXT,
  promotor TEXT NOT NULL,
  capacidad_kw NUMERIC NOT NULL DEFAULT 0,
  estado TEXT NOT NULL DEFAULT 'Operativa',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.plantas TO authenticated;
GRANT ALL ON public.plantas TO service_role;

ALTER TABLE public.plantas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin or own org view plantas" ON public.plantas
FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin') OR promotor = public.get_user_org(auth.uid()));

CREATE POLICY "Admin manage plantas insert" ON public.plantas
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin manage plantas update" ON public.plantas
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin manage plantas delete" ON public.plantas
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_plantas_updated_at
BEFORE UPDATE ON public.plantas
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ===== generacion =====
CREATE TABLE public.generacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  planta_id UUID NOT NULL REFERENCES public.plantas(id) ON DELETE CASCADE,
  ts TIMESTAMPTZ NOT NULL,
  kwh_generados NUMERIC NOT NULL DEFAULT 0,
  potencia_kw NUMERIC NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_generacion_planta_ts ON public.generacion(planta_id, ts DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.generacion TO authenticated;
GRANT ALL ON public.generacion TO service_role;

ALTER TABLE public.generacion ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin or own org view generacion" ON public.generacion
FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR EXISTS (
    SELECT 1 FROM public.plantas p
    WHERE p.id = generacion.planta_id
      AND p.promotor = public.get_user_org(auth.uid())
  )
);

CREATE POLICY "Admin insert generacion" ON public.generacion
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin update generacion" ON public.generacion
FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin delete generacion" ON public.generacion
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Realtime
ALTER TABLE public.generacion REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.generacion;
ALTER TABLE public.plantas REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.plantas;
