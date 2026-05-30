import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export type Notif = {
  id: string;
  user_id: string;
  tipo: "preliquidacion" | "desviacion_generacion" | "informativa";
  titulo: string;
  mensaje: string;
  planta_id: string | null;
  leida: boolean;
  prioridad: "alta" | "media" | "baja";
  created_at: string;
};

export const useNotifications = () => {
  const { user } = useAuth();
  const [items, setItems] = useState<Notif[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) { setItems([]); setLoading(false); return; }
    const { data } = await supabase
      .from("notificaciones")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    setItems((data ?? []) as Notif[]);
    setLoading(false);
  };

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase.channel(`notif-${user.id}-${Math.random().toString(36).slice(2)}`);
    ch.on("postgres_changes",
      { event: "*", schema: "public", table: "notificaciones" },
      () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id]);

  const unreadCount = items.filter((n) => !n.leida).length;

  const markRead = async (id: string) => {
    await supabase.from("notificaciones").update({ leida: true }).eq("id", id);
  };
  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notificaciones").update({ leida: true })
      .eq("user_id", user.id).eq("leida", false);
  };

  return { items, loading, unreadCount, markRead, markAllRead, refresh: load };
};
