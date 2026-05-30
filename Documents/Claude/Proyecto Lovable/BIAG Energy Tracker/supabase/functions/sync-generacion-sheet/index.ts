import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SHEET_ID = "1TCRfR0busobF8JOn6dp70uB5AxO4srf9yLpzVdZVK-g";
const CSV_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=0`;
const HORAS = Array.from({ length: 24 }, (_, i) => `H${i}`);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const inicio = new Date().toISOString();
  let procesadas = 0;
  let insertadas = 0;

  try {
    const res = await fetch(CSV_URL, { redirect: "follow" });
    if (!res.ok) throw new Error(`Sheet HTTP ${res.status}`);
    const csv = await res.text();
    const filas = parsearCSV(csv);

    const datos = filas.filter((f) =>
      f["Tipo de medidor"]?.trim() === "P - Principal" &&
      f["Tipo Frontera"]?.trim() === "Tipo Generacion"
    );

    const { data: plantas } = await supabase
      .from("plantas")
      .select("id, codigo_sic")
      .not("codigo_sic", "is", null);

    const mapaSIC = new Map((plantas ?? []).map((p: any) => [p.codigo_sic, p.id]));

    const registros: any[] = [];
    for (const fila of datos) {
      procesadas++;
      const codigoSic = fila["Codigo sic"]?.trim();
      const plantaId = mapaSIC.get(codigoSic);
      if (!plantaId) continue;

      const fechaOp = fila["Fecha de operación"]?.trim();
      const fechaRep = fila["Fecha de reporte"]?.trim() || null;
      if (!fechaOp) continue;

      for (let h = 0; h < 24; h++) {
        registros.push({
          planta_id: plantaId,
          fecha_operacion: fechaOp,
          hora: h,
          kwh: parseFloat(fila[HORAS[h]] ?? "0") || 0,
          fecha_reporte: fechaRep,
          synced_at: new Date().toISOString(),
        });
      }
    }

    for (let i = 0; i < registros.length; i += 500) {
      const { error } = await supabase
        .from("generacion")
        .upsert(registros.slice(i, i + 500), {
          onConflict: "planta_id,fecha_operacion,hora",
        });
      if (error) throw error;
      insertadas += Math.min(500, registros.length - i);
    }

    await verificarDesviaciones(supabase);

    await supabase.from("sync_log").insert({
      filas_procesadas: procesadas,
      filas_insertadas: insertadas,
      estado: "exitoso",
      iniciado_en: inicio,
      completado_en: new Date().toISOString(),
    });

    return new Response(JSON.stringify({ ok: true, procesadas, insertadas }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    await supabase.from("sync_log").insert({
      filas_procesadas: procesadas,
      estado: "error",
      mensaje_error: err.message,
      iniciado_en: inicio,
      completado_en: new Date().toISOString(),
    });
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function parsearCSV(texto: string): Record<string, string>[] {
  const lineas = texto.replace(/\r/g, "").split("\n").filter((l) => l.trim());
  const headers = lineas[0].split(",").map((h) => h.replace(/"/g, "").trim());
  return lineas.slice(1).map((l) => {
    const v = l.split(",").map((x) => x.replace(/"/g, "").trim());
    return Object.fromEntries(headers.map((h, i) => [h, v[i] ?? ""]));
  });
}

async function verificarDesviaciones(supabase: any) {
  const ayer = new Date();
  ayer.setDate(ayer.getDate() - 1);
  const fechaAyer = ayer.toISOString().split("T")[0];
  const hace31 = new Date(ayer);
  hace31.setDate(hace31.getDate() - 30);
  const fecha31 = hace31.toISOString().split("T")[0];

  const { data: ayerData } = await supabase
    .from("generacion_diaria")
    .select("planta_id, planta, kwh_dia, promotor_id")
    .eq("fecha_operacion", fechaAyer);

  if (!ayerData?.length) return;

  const { data: admins } = await supabase
    .from("user_roles").select("user_id").eq("role", "admin");

  for (const { planta_id, planta, kwh_dia, promotor_id } of ayerData) {
    const { data: hist } = await supabase
      .from("generacion_diaria")
      .select("kwh_dia")
      .eq("planta_id", planta_id)
      .gte("fecha_operacion", fecha31)
      .lt("fecha_operacion", fechaAyer);

    if (!hist?.length) continue;
    const promedio = hist.reduce((s: number, r: any) => s + Number(r.kwh_dia), 0) / hist.length;
    if (promedio === 0) continue;

    const desv = ((kwh_dia - promedio) / promedio) * 100;
    if (desv <= 30 && desv >= -25) continue;

    const sube = desv > 0;
    const titulo = `${sube ? "⬆️ Aumento" : "⬇️ Caída"} inusual · ${planta}`;
    const mensaje = [
      `📅 Fecha: ${fechaAyer}`,
      `⚡ Generación: ${Number(kwh_dia).toFixed(0)} kWh`,
      `📊 Promedio 30 días: ${promedio.toFixed(0)} kWh`,
      `📉 Desviación: ${desv.toFixed(1)}%`,
      `🔍 Posible causa: ${sube
        ? "Dato atípico positivo o mejora excepcional de irradiancia"
        : "Falla técnica, sombreado, desconexión o avería en inversor"}`,
    ].join("\n");

    const prioridad = Math.abs(desv) > 50 ? "alta" : "media";
    const notifs: any[] = [];

    if (promotor_id) {
      notifs.push({ user_id: promotor_id, tipo: "desviacion_generacion", titulo, mensaje, planta_id, prioridad });
    }
    for (const a of admins ?? []) {
      notifs.push({ user_id: a.user_id, tipo: "desviacion_generacion", titulo, mensaje, planta_id, prioridad });
    }

    if (notifs.length) await supabase.from("notificaciones").insert(notifs);
  }
}
