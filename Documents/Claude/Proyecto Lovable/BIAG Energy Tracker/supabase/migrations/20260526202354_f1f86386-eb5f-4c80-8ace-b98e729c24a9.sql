
ALTER TABLE public.plantas
  ADD COLUMN IF NOT EXISTS latitud NUMERIC,
  ADD COLUMN IF NOT EXISTS longitud NUMERIC,
  ADD COLUMN IF NOT EXISTS tipo TEXT NOT NULL DEFAULT 'solar',
  ADD COLUMN IF NOT EXISTS municipio TEXT,
  ADD COLUMN IF NOT EXISTS provincia TEXT,
  ADD COLUMN IF NOT EXISTS fecha_conexion DATE,
  ADD COLUMN IF NOT EXISTS potencia_instalada_kw NUMERIC;

-- Backfill potencia_instalada_kw from capacidad_kw
UPDATE public.plantas SET potencia_instalada_kw = capacidad_kw WHERE potencia_instalada_kw IS NULL;

-- Seed coordinates for the 3 existing plantas (Colombia)
UPDATE public.plantas SET latitud = 10.4631, longitud = -73.2532, municipio = 'Valledupar', provincia = 'Cesar', tipo = 'solar', fecha_conexion = '2024-03-15', estado = 'Operativa'
WHERE id = '11111111-1111-1111-1111-111111111111';

UPDATE public.plantas SET latitud = 6.2442, longitud = -75.5812, municipio = 'Medellín', provincia = 'Antioquia', tipo = 'solar', fecha_conexion = '2023-11-01', estado = 'Operativa'
WHERE id = '22222222-2222-2222-2222-222222222222';

UPDATE public.plantas SET latitud = 11.5444, longitud = -72.9072, municipio = 'Riohacha', provincia = 'La Guajira', tipo = 'eolica', fecha_conexion = '2024-06-10', estado = 'Alerta'
WHERE id = '33333333-3333-3333-3333-333333333333';
