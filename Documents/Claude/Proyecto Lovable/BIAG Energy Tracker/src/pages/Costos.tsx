import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { fmtCOP } from "@/lib/format";
import { toast } from "sonner";

type Planta = { id: string; nombre: string; promotor: string };
type CostoRow = {
  id?: string;
  grupo: string;
  planta_nombre: string | null;
  promotor: string;
  fecha: string;
  costo_representacion: number;
  arranque_parada: number;
  consumo_propio: number;
  cnd_sic: number;
  publicado: boolean;
  publicado_at: string | null;
};

const firstOfMonth = (d: Date) =>
  new Date(Date.UTC(d.getFullYear(), d.getMonth(), 1)).toISOString().slice(0, 10);

const fmtMonth = (d: Date) => {
  const s = format(d, "LLLL yyyy", { locale: es });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

const total = (r: Pick<CostoRow, "costo_representacion" | "arranque_parada" | "consumo_propio" | "cnd_sic">) =>
  Number(r.costo_representacion || 0) +
  Number(r.arranque_parada || 0) +
  Number(r.consumo_propio || 0) +
  Number(r.cnd_sic || 0);

// ----------------------- ADMIN VIEW -----------------------
const AdminCostos = () => {
  const [mes, setMes] = useState<Date>(new Date());
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [rows, setRows] = useState<Record<string, CostoRow>>({}); // key: planta.nombre
  const [loading, setLoading] = useState(false);
  const [savingId, setSavingId] = useState<string>("");

  const fecha = firstOfMonth(mes);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [{ data: ps }, { data: cs }] = await Promise.all([
        supabase.from("plantas").select("id, nombre, promotor").order("nombre"),
        supabase.from("costos").select("*").eq("fecha", fecha),
      ]);
      const plist = (ps ?? []) as Planta[];
      setPlantas(plist);
      const byName: Record<string, CostoRow> = {};
      (cs ?? []).forEach((c: any) => { byName[c.grupo] = c as CostoRow; });
      const merged: Record<string, CostoRow> = {};
      plist.forEach((p) => {
        merged[p.nombre] = byName[p.nombre] ?? {
          grupo: p.nombre,
          planta_nombre: p.nombre,
          promotor: p.promotor,
          fecha,
          costo_representacion: 0,
          arranque_parada: 0,
          consumo_propio: 0,
          cnd_sic: 0,
          publicado: false,
          publicado_at: null,
        };
      });
      setRows(merged);
      setLoading(false);
    })();
  }, [fecha]);

  const setField = (planta: string, field: keyof CostoRow, value: any) => {
    setRows((prev) => ({ ...prev, [planta]: { ...prev[planta], [field]: value } }));
  };

  const upsert = async (planta: Planta, publicar: boolean) => {
    setSavingId(planta.nombre);
    const r = rows[planta.nombre];
    const payload: any = {
      grupo: planta.nombre,
      planta_nombre: planta.nombre,
      promotor: planta.promotor,
      fecha,
      costo_representacion: Number(r.costo_representacion) || 0,
      arranque_parada: Number(r.arranque_parada) || 0,
      consumo_propio: Number(r.consumo_propio) || 0,
      cnd_sic: Number(r.cnd_sic) || 0,
      publicado: publicar ? true : r.publicado,
    };
    if (publicar) payload.publicado_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("costos")
      .upsert(payload, { onConflict: "grupo,fecha" })
      .select()
      .single();

    setSavingId("");
    if (error) { toast.error("Error: " + error.message); return; }
    setRows((prev) => ({ ...prev, [planta.nombre]: data as CostoRow }));
    toast.success(publicar ? "Publicado" : "Guardado");
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[220px] justify-start text-left font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {fmtMonth(mes)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={mes}
              onSelect={(d) => d && setMes(d)}
              defaultMonth={mes}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/60 text-muted-foreground text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-semibold">Planta</th>
                <th className="text-right px-4 py-3 font-semibold">Costo Representación</th>
                <th className="text-right px-4 py-3 font-semibold">Arranque/Parada</th>
                <th className="text-right px-4 py-3 font-semibold">Consumo Propio</th>
                <th className="text-right px-4 py-3 font-semibold">CND/SIC</th>
                <th className="text-right px-4 py-3 font-semibold">Total</th>
                <th className="text-center px-4 py-3 font-semibold">Estado</th>
                <th className="text-center px-4 py-3 font-semibold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="text-center py-12 text-muted-foreground">Cargando…</td></tr>
              )}
              {!loading && plantas.length === 0 && (
                <tr><td colSpan={8} className="text-center py-12 text-muted-foreground">No hay plantas</td></tr>
              )}
              {!loading && plantas.map((p) => {
                const r = rows[p.nombre];
                if (!r) return null;
                const isSaving = savingId === p.nombre;
                return (
                  <tr key={p.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{p.nombre}</td>
                    {(["costo_representacion","arranque_parada","consumo_propio","cnd_sic"] as const).map((f) => (
                      <td key={f} className="px-2 py-2 w-[150px]">
                        <Input
                          type="number"
                          value={r[f] ?? 0}
                          onChange={(e) => setField(p.nombre, f, e.target.value)}
                          className="h-8 text-right tabular-nums"
                        />
                      </td>
                    ))}
                    <td className="px-4 py-3 text-right tabular-nums font-semibold text-green-600">
                      {fmtCOP(total(r))}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {r.publicado ? (
                        <Badge className="bg-green-600 hover:bg-green-600 text-white">Publicado</Badge>
                      ) : (
                        <Badge variant="secondary">Borrador</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2 justify-center">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isSaving}
                          onClick={() => upsert(p, false)}
                          className="border-blue-500 text-blue-600 hover:bg-blue-50"
                        >
                          Guardar
                        </Button>
                        <Button
                          size="sm"
                          disabled={isSaving}
                          onClick={() => upsert(p, true)}
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          Publicar
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ----------------------- PROMOTOR VIEW -----------------------
const PromotorCostos = () => {
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [plantaSel, setPlantaSel] = useState<string>("all");
  const [mes, setMes] = useState<Date | undefined>(new Date());
  const [rows, setRows] = useState<CostoRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("plantas").select("id, nombre, promotor").order("nombre");
      setPlantas((data ?? []) as Planta[]);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      let q = supabase.from("costos").select("*").eq("publicado", true);
      if (plantaSel !== "all") q = q.eq("grupo", plantaSel);
      if (mes) q = q.eq("fecha", firstOfMonth(mes));
      const { data } = await q.order("fecha", { ascending: false });
      setRows((data ?? []) as CostoRow[]);
      setLoading(false);
    })();
  }, [plantaSel, mes]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Select value={plantaSel} onValueChange={setPlantaSel}>
          <SelectTrigger className="w-[240px]"><SelectValue placeholder="Planta" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las plantas</SelectItem>
            {plantas.map((p) => (
              <SelectItem key={p.id} value={p.nombre}>{p.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className="w-[220px] justify-start text-left font-normal">
              <CalendarIcon className="mr-2 h-4 w-4" />
              {mes ? fmtMonth(mes) : "Todos los meses"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={mes}
              onSelect={setMes}
              defaultMonth={mes}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>

        {mes && (
          <Button variant="ghost" size="sm" onClick={() => setMes(undefined)}>
            Ver histórico
          </Button>
        )}
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/60 text-muted-foreground text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-semibold">Período</th>
                <th className="text-left px-4 py-3 font-semibold">Planta</th>
                <th className="text-right px-4 py-3 font-semibold">Costo Representación</th>
                <th className="text-right px-4 py-3 font-semibold">Arranque/Parada</th>
                <th className="text-right px-4 py-3 font-semibold">Consumo Propio</th>
                <th className="text-right px-4 py-3 font-semibold">CND/SIC</th>
                <th className="text-right px-4 py-3 font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={7} className="text-center py-12 text-muted-foreground">Cargando…</td></tr>
              )}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={7} className="text-center py-12 text-muted-foreground">
                  No hay costos publicados para este período.
                </td></tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-border hover:bg-muted/30">
                  <td className="px-4 py-3 font-medium">{fmtMonth(new Date(r.fecha + "T00:00:00Z"))}</td>
                  <td className="px-4 py-3">{r.planta_nombre ?? r.grupo}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtCOP(Number(r.costo_representacion))}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtCOP(Number(r.arranque_parada))}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtCOP(Number(r.consumo_propio))}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtCOP(Number(r.cnd_sic))}</td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-green-600">
                    {fmtCOP(total(r))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ----------------------- PAGE -----------------------
const Costos = () => {
  const { role, loading } = useAuth();

  return (
    <AppLayout
      title="Costos"
      subtitle={role === "admin" ? "Gestión de costos operacionales por planta" : "Costos operacionales publicados"}
    >
      {loading ? (
        <div className="text-muted-foreground text-sm">Cargando…</div>
      ) : role === "admin" ? (
        <AdminCostos />
      ) : (
        <PromotorCostos />
      )}
    </AppLayout>
  );
};

export default Costos;
