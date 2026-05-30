
-- 1) PROFILES: añadir role
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT CHECK (role IN ('admin','promotor')) DEFAULT 'promotor';

-- 2) PLANTAS: nuevas columnas
ALTER TABLE public.plantas
  ADD COLUMN IF NOT EXISTS nombre_sheet TEXT,
  ADD COLUMN IF NOT EXISTS codigo_sic TEXT,
  ADD COLUMN IF NOT EXISTS cgm TEXT DEFAULT 'Crc0295',
  ADD COLUMN IF NOT EXISTS promotor_id UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS tecnologia TEXT DEFAULT 'Solar',
  ADD COLUMN IF NOT EXISTS departamento TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS plantas_codigo_sic_uniq
  ON public.plantas(codigo_sic) WHERE codigo_sic IS NOT NULL;

-- 3) GENERACION: añadir campos del Sheet
ALTER TABLE public.generacion
  ADD COLUMN IF NOT EXISTS fecha_operacion DATE,
  ADD COLUMN IF NOT EXISTS hora SMALLINT CHECK (hora >= 0 AND hora <= 23),
  ADD COLUMN IF NOT EXISTS kwh NUMERIC(12,4) DEFAULT 0,
  ADD COLUMN IF NOT EXISTS fecha_reporte TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS synced_at TIMESTAMPTZ DEFAULT NOW();

CREATE UNIQUE INDEX IF NOT EXISTS generacion_planta_fecha_hora_uniq
  ON public.generacion(planta_id, fecha_operacion, hora)
  WHERE fecha_operacion IS NOT NULL AND hora IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_gen_planta_fecha ON public.generacion(planta_id, fecha_operacion);
CREATE INDEX IF NOT EXISTS idx_gen_fecha ON public.generacion(fecha_operacion);

-- 4) LIQUIDACIONES: nuevas columnas
ALTER TABLE public.liquidaciones
  ADD COLUMN IF NOT EXISTS planta_id UUID REFERENCES public.plantas(id),
  ADD COLUMN IF NOT EXISTS promotor_id UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS periodo DATE,
  ADD COLUMN IF NOT EXISTS kwh_total NUMERIC(15,4),
  ADD COLUMN IF NOT EXISTS valor_ipp NUMERIC(10,4),
  ADD COLUMN IF NOT EXISTS valor_total NUMERIC(15,2),
  ADD COLUMN IF NOT EXISTS aprobado_en TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS aprobado_por UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS notas TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS liquidaciones_planta_periodo_uniq
  ON public.liquidaciones(planta_id, periodo)
  WHERE planta_id IS NOT NULL AND periodo IS NOT NULL;

-- 5) SYNC_LOG
CREATE TABLE IF NOT EXISTS public.sync_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  filas_procesadas INT DEFAULT 0,
  filas_insertadas INT DEFAULT 0,
  estado TEXT CHECK (estado IN ('exitoso','error')),
  mensaje_error TEXT,
  iniciado_en TIMESTAMPTZ DEFAULT NOW(),
  completado_en TIMESTAMPTZ
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sync_log TO authenticated;
GRANT ALL ON public.sync_log TO service_role;

ALTER TABLE public.sync_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view sync_log"
  ON public.sync_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins insert sync_log"
  ON public.sync_log FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update sync_log"
  ON public.sync_log FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins delete sync_log"
  ON public.sync_log FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 6) INSERTAR 20 PLANTAS (manteniendo la columna existente "promotor" NOT NULL)
INSERT INTO public.plantas
  (nombre, nombre_sheet, codigo_sic, promotor, municipio, departamento, provincia, estado, tecnologia, tipo, latitud, longitud)
VALUES
  ('DELTA 2',   'GD DELTA 2', 'Frt79811', 'Evolti', 'Taminango',  'Nariño', 'Nariño', 'Operativa', 'Solar', 'solar', 1.5668, -77.2688),
  ('LYRA 1',    'GD LYRA',    'Frt87819', 'Evolti', 'Mercaderes', 'Cauca',  'Cauca',  'Operativa', 'Solar', 'solar', 1.7888, -77.1694),
  ('ORBIS',     'ORBIS GD',   'Frt88278', 'Evolti', 'Mercaderes', 'Cauca',  'Cauca',  'Operativa', 'Solar', 'solar', 1.7890, -77.1700),
  ('POLARIS 3', 'POLARIS 3',  'Frt89703', 'Evolti', 'Mercaderes', 'Cauca',  'Cauca',  'Operativa', 'Solar', 'solar', 1.7880, -77.1688),
  ('NAOS 2',    NULL,         NULL,        'Evolti', 'Taminango',  'Nariño', 'Nariño', 'Operativa', 'Solar', 'solar', 1.5672, -77.2695),
  ('NAOS 3',    NULL,         NULL,        'Evolti', 'Taminango',  'Nariño', 'Nariño', 'Operativa', 'Solar', 'solar', 1.5675, -77.2700),
  ('POLARIS 4', NULL, NULL, 'Evolti', 'Mercaderes',   'Nariño', 'Nariño', 'Pendiente', 'Solar', 'solar', 1.7885, -77.1698),
  ('NOVA 1',    NULL, NULL, 'Evolti', 'Chachagüí',    'Nariño', 'Nariño', 'Pendiente', 'Solar', 'solar', 1.4139, -77.2736),
  ('NAOS 4',    NULL, NULL, 'Evolti', 'El Bordo',     'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 2.0833, -76.9833),
  ('NAOS 5',    NULL, NULL, 'Evolti', 'El Bordo',     'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 2.0836, -76.9836),
  ('EVOLTI 1',  NULL, NULL, 'Evolti', 'El Estrecho',  'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 1.2000, -77.0000),
  ('LYRA 2',    NULL, NULL, 'Evolti', 'Mercaderes',   'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 1.7892, -77.1692),
  ('DELTA 3',   NULL, NULL, 'Evolti', 'San Lorenzo',  'Nariño', 'Nariño', 'Pendiente', 'Solar', 'solar', 1.5917, -77.2583),
  ('NAOS 6',    NULL, NULL, 'Evolti', 'El Bordo',     'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 2.0839, -76.9839),
  ('NOVA 2',    NULL, NULL, 'Evolti', 'Chachagüí',    'Nariño', 'Nariño', 'Pendiente', 'Solar', 'solar', 1.4142, -77.2740),
  ('DELTA 4',   NULL, NULL, 'Evolti', 'San Lorenzo',  'Nariño', 'Nariño', 'Pendiente', 'Solar', 'solar', 1.5920, -77.2580),
  ('ASTRA 1',   NULL, NULL, 'Evolti', 'El Estrecho',  'Cauca',  'Cauca',  'Pendiente', 'Solar', 'solar', 1.2003, -77.0003),
  ('TITAN',     NULL, NULL, 'Hybrytec', 'Astrea', 'Cesar', 'Cesar', 'Pendiente', 'Solar', 'solar', 9.4969, -74.0017),
  ('RIGEL',     NULL, NULL, 'Hybrytec', 'Astrea', 'Cesar', 'Cesar', 'Pendiente', 'Solar', 'solar', 9.4972, -74.0020),
  ('CALYPSO',   NULL, NULL, 'Hybrytec', 'Astrea', 'Cesar', 'Cesar', 'Pendiente', 'Solar', 'solar', 9.4975, -74.0023)
ON CONFLICT DO NOTHING;

-- 7) VISTAS
CREATE OR REPLACE VIEW public.generacion_diaria AS
SELECT
  p.id AS planta_id,
  p.nombre AS planta,
  p.departamento,
  p.promotor_id,
  g.fecha_operacion,
  SUM(g.kwh)  AS kwh_dia,
  MAX(g.kwh)  AS kwh_pico_hora,
  COUNT(CASE WHEN g.kwh > 0 THEN 1 END) AS horas_generando
FROM public.generacion g
JOIN public.plantas p ON p.id = g.planta_id
WHERE g.fecha_operacion IS NOT NULL
GROUP BY p.id, p.nombre, p.departamento, p.promotor_id, g.fecha_operacion;

CREATE OR REPLACE VIEW public.generacion_mensual AS
SELECT
  planta_id, planta, promotor_id, mes, kwh_mes,
  ROUND(AVG(kwh_mes) OVER (
    PARTITION BY planta_id
    ORDER BY mes
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ), 2) AS promedio_3_meses_kwh
FROM (
  SELECT
    p.id AS planta_id,
    p.nombre AS planta,
    p.promotor_id,
    DATE_TRUNC('month', g.fecha_operacion)::DATE AS mes,
    SUM(g.kwh) AS kwh_mes
  FROM public.generacion g
  JOIN public.plantas p ON p.id = g.planta_id
  WHERE g.fecha_operacion IS NOT NULL
  GROUP BY p.id, p.nombre, p.promotor_id, DATE_TRUNC('month', g.fecha_operacion)
) t;

GRANT SELECT ON public.generacion_diaria TO authenticated;
GRANT SELECT ON public.generacion_mensual TO authenticated;
