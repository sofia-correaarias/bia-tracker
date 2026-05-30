
-- 1) Tabla de carpetas
CREATE TABLE public.planta_carpetas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  planta_id uuid NOT NULL REFERENCES public.plantas(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.planta_carpetas(id) ON DELETE CASCADE,
  nombre text NOT NULL,
  es_default boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_planta_carpetas_planta ON public.planta_carpetas(planta_id);
CREATE INDEX idx_planta_carpetas_parent ON public.planta_carpetas(parent_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.planta_carpetas TO authenticated;
GRANT ALL ON public.planta_carpetas TO service_role;

ALTER TABLE public.planta_carpetas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin or own org view carpetas"
  ON public.planta_carpetas FOR SELECT TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (SELECT 1 FROM public.plantas p WHERE p.id = planta_carpetas.planta_id AND p.promotor = get_user_org(auth.uid()))
  );

CREATE POLICY "Admin or own org insert carpetas"
  ON public.planta_carpetas FOR INSERT TO authenticated
  WITH CHECK (
    has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (SELECT 1 FROM public.plantas p WHERE p.id = planta_carpetas.planta_id AND p.promotor = get_user_org(auth.uid()))
  );

CREATE POLICY "Admin or own org update carpetas"
  ON public.planta_carpetas FOR UPDATE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR EXISTS (SELECT 1 FROM public.plantas p WHERE p.id = planta_carpetas.planta_id AND p.promotor = get_user_org(auth.uid()))
  );

CREATE POLICY "Admin or own org delete carpetas"
  ON public.planta_carpetas FOR DELETE TO authenticated
  USING (
    has_role(auth.uid(), 'admin'::app_role)
    OR (
      EXISTS (SELECT 1 FROM public.plantas p WHERE p.id = planta_carpetas.planta_id AND p.promotor = get_user_org(auth.uid()))
      AND es_default = false
    )
  );

-- 2) Trigger: al crear una planta, crear carpetas por defecto
CREATE OR REPLACE FUNCTION public.create_default_planta_carpetas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.planta_carpetas (planta_id, nombre, es_default)
  VALUES (NEW.id, 'Contratos', true), (NEW.id, 'Documentos', true);
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_plantas_default_carpetas
AFTER INSERT ON public.plantas
FOR EACH ROW EXECUTE FUNCTION public.create_default_planta_carpetas();

-- 3) Backfill carpetas por defecto en plantas existentes
INSERT INTO public.planta_carpetas (planta_id, nombre, es_default)
SELECT p.id, 'Contratos', true
FROM public.plantas p
WHERE NOT EXISTS (
  SELECT 1 FROM public.planta_carpetas c
  WHERE c.planta_id = p.id AND c.parent_id IS NULL AND c.nombre = 'Contratos'
);

INSERT INTO public.planta_carpetas (planta_id, nombre, es_default)
SELECT p.id, 'Documentos', true
FROM public.plantas p
WHERE NOT EXISTS (
  SELECT 1 FROM public.planta_carpetas c
  WHERE c.planta_id = p.id AND c.parent_id IS NULL AND c.nombre = 'Documentos'
);

-- 4) Bucket de almacenamiento privado
INSERT INTO storage.buckets (id, name, public)
VALUES ('planta-docs', 'planta-docs', false)
ON CONFLICT (id) DO NOTHING;

-- 5) Policies de storage. Path convenido: {planta_id}/{carpeta_id}/{filename}
CREATE POLICY "Admin manage planta-docs"
  ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'planta-docs' AND has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (bucket_id = 'planta-docs' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Own org view planta-docs"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'planta-docs'
    AND EXISTS (
      SELECT 1 FROM public.plantas p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.promotor = get_user_org(auth.uid())
    )
  );

CREATE POLICY "Own org upload planta-docs"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'planta-docs'
    AND EXISTS (
      SELECT 1 FROM public.plantas p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.promotor = get_user_org(auth.uid())
    )
  );

CREATE POLICY "Own org delete planta-docs"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'planta-docs'
    AND EXISTS (
      SELECT 1 FROM public.plantas p
      WHERE p.id::text = (storage.foldername(name))[1]
        AND p.promotor = get_user_org(auth.uid())
    )
  );
