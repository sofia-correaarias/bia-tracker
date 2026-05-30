
ALTER TABLE public.costos
  ADD COLUMN IF NOT EXISTS publicado boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS publicado_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS planta_nombre text;

UPDATE public.costos SET planta_nombre = grupo WHERE planta_nombre IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS costos_grupo_fecha_unique ON public.costos (grupo, fecha);
