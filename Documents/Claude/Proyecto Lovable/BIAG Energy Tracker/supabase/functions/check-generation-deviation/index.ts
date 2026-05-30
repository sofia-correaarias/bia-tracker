import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const now = new Date();
  const yStart = new Date(now); yStart.setUTCHours(0, 0, 0, 0); yStart.setUTCDate(yStart.getUTCDate() - 1);
  const yEnd = new Date(yStart); yEnd.setUTCHours(23, 59, 59, 999);
  const win30Start = new Date(yStart); win30Start.setUTCDate(win30Start.getUTCDate() - 30);

  const { data: plantas } = await admin.from("plantas").select("id, nombre, promotor");
  if (!plantas?.length) {
    return new Response(JSON.stringify({ checked: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }

  const { data: adminRows } = await admin.from("user_roles").select("user_id").eq("role", "admin");
  const adminIds = (adminRows ?? []).map((r: any) => r.user_id);

  const created: any[] = [];

  for (const p of plantas) {
    const { data: g30 } = await admin
      .from("generacion")
      .select("ts, kwh_generados")
      .eq("planta_id", p.id)
      .gte("ts", win30Start.toISOString())
      .lt("ts", yStart.toISOString());

    const total30 = (g30 ?? []).reduce((s: number, r: any) => s + Number(r.kwh_generados), 0);
    const dailyAvg = total30 / 30;

    const { data: gY } = await admin
      .from("generacion")
      .select("kwh_generados")
      .eq("planta_id", p.id)
      .gte("ts", yStart.toISOString())
      .lte("ts", yEnd.toISOString());
    const yKwh = (gY ?? []).reduce((s: number, r: any) => s + Number(r.kwh_generados), 0);

    if (dailyAvg <= 0) continue;
    const dev = ((yKwh - dailyAvg) / dailyAvg) * 100;

    if (dev > 30 || dev < -25) {
      const causes = dev < 0
        ? "Posibles causas: nubosidad alta, fallo en inversores, mantenimiento no programado, suciedad en paneles."
        : "Posibles causas: condiciones óptimas inusuales, recalibración de medidores, o lectura anómala (revisar).";
      const titulo = `⚠️ Desviación de generación: ${p.nombre}`;
      const mensaje =
        `Generación esperada (promedio 30 días): ${dailyAvg.toFixed(0)} kWh\n` +
        `Generación real ayer: ${yKwh.toFixed(0)} kWh\n` +
        `Desviación: ${dev > 0 ? "+" : ""}${dev.toFixed(1)}%\n\n${causes}`;
      const prioridad = Math.abs(dev) > 50 ? "alta" : "media";

      const { data: promRows } = await admin
        .from("profiles")
        .select("id")
        .eq("organization_name", p.promotor)
        .eq("is_active", true);

      const recipients = new Set<string>([
        ...adminIds,
        ...((promRows ?? []).map((r: any) => r.id)),
      ]);

      for (const uid of recipients) {
        const { data: ins } = await admin.from("notificaciones").insert({
          user_id: uid, tipo: "desviacion_generacion", titulo, mensaje,
          planta_id: p.id, prioridad,
        }).select("id").single();
        if (ins) created.push(ins.id);
      }
    }
  }

  return new Response(JSON.stringify({ checked: plantas.length, created: created.length }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
