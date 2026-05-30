import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface Costo {
  id: string;
  fecha: string;
  grupo: string;
  promotor: string;
  costo_representacion: number;
  arranque_parada: number;
  consumo_propio: number;
  cnd_sic: number;
}

export const useCostos = () =>
  useQuery({
    queryKey: ["costos"],
    queryFn: async (): Promise<Costo[]> => {
      const { data, error } = await supabase
        .from("costos")
        .select("*")
        .order("fecha", { ascending: true });
      if (error) throw error;
      return (data ?? []).map((r: any) => ({
        ...r,
        costo_representacion: Number(r.costo_representacion),
        arranque_parada: Number(r.arranque_parada),
        consumo_propio: Number(r.consumo_propio),
        cnd_sic: Number(r.cnd_sic),
      }));
    },
  });

export const totalCosto = (c: Costo) =>
  c.costo_representacion + c.arranque_parada + c.consumo_propio + c.cnd_sic;
