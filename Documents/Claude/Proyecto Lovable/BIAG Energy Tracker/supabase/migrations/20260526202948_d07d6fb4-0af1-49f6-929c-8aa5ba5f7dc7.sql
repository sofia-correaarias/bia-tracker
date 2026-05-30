
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE TABLE public.notificaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('preliquidacion','desviacion_generacion','informativa')),
  titulo TEXT NOT NULL,
  mensaje TEXT NOT NULL,
  planta_id UUID REFERENCES public.plantas(id) ON DELETE SET NULL,
  leida BOOLEAN NOT NULL DEFAULT false,
  prioridad TEXT NOT NULL DEFAULT 'media' CHECK (prioridad IN ('alta','media','baja')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL
);

CREATE INDEX idx_notif_user_unread ON public.notificaciones(user_id, leida, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notificaciones TO authenticated;
GRANT ALL ON public.notificaciones TO service_role;

ALTER TABLE public.notificaciones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User sees own or admin sees all" ON public.notificaciones
FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "User updates own (mark read)" ON public.notificaciones
FOR UPDATE TO authenticated
USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin inserts notifications" ON public.notificaciones
FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admin deletes notifications" ON public.notificaciones
FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.notificaciones REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notificaciones;

-- RPC: send pre-liquidation notification to all users of a promotor org for a given month
CREATE OR REPLACE FUNCTION public.notify_preliquidacion(_promotor TEXT, _fecha DATE)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inserted INTEGER := 0;
  caller UUID := auth.uid();
BEGIN
  IF NOT public.has_role(caller, 'admin') THEN
    RAISE EXCEPTION 'Only admins can send pre-liquidations';
  END IF;

  INSERT INTO public.notificaciones (user_id, tipo, titulo, mensaje, prioridad, created_by)
  SELECT
    p.id,
    'preliquidacion',
    'Preliquidación ' || to_char(_fecha, 'TMMonth YYYY') || ' lista para aprobación',
    'La preliquidación del mes de ' || to_char(_fecha, 'TMMonth YYYY') || ' para ' || _promotor || ' está lista para tu revisión y aprobación.',
    'alta',
    caller
  FROM public.profiles p
  WHERE p.organization_name = _promotor AND p.is_active = true;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  RETURN inserted;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.notify_preliquidacion(TEXT, DATE) FROM PUBLIC, anon;
