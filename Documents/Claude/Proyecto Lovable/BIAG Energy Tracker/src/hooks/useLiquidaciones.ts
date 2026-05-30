import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Liquidacion } from "@/lib/liquidacion";

export const useLiquidaciones = () =>
  useQuery({
    queryKey: ["liquidaciones"],
    queryFn: async (): Promise<Liquidacion[]> => {
      const { data, error } = await supabase
        .from("liquidaciones")
        .select("*")
        .order("fecha", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((r: any) => ({
        ...r,
        ipp_base: Number(r.ipp_base),
        ipp_facturacion: Number(r.ipp_facturacion),
        cantidad_kwh: Number(r.cantidad_kwh),
        tarifa_base: Number(r.tarifa_base),
        generacion_real_kwh: r.generacion_real_kwh != null ? Number(r.generacion_real_kwh) : null,
      })) as Liquidacion[];
    },
  });
