import { useEffect, useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { CalendarIcon, Activity, Zap, Gauge, MapPin, Eye, EyeOff } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { MapaActivos } from "@/components/MapaActivos";

type Planta = {
  id: string; nombre: string; ubicacion: string | null;
  promotor: string; capacidad_kw: number; estado: string;
};
type Lectura = { planta_id: string; ts: string; kwh_generados: number; potencia_kw: number };

const fmtNum = (n: number, d = 0) =>
  new Intl.NumberFormat("es-CO", { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);

export default function Plantas() {
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [plantaSel, setPlantaSel] = useState<string>("all");
  const [mode, setMode] = useState<"day" | "month">("day");
  const [date, setDate] = useState<Date>(new Date());
  const [lecturas, setLecturas] = useState<Lectura[]>([]);
  const [latest, setLatest] = useState<Record<string, Lectura>>({});
  const [todayKwh, setTodayKwh] = useState<Record<string, number>>({});
  const [monthAvail, setMonthAvail] = useState<Record<string, number>>({});
  const [loadingPlantas, setLoadingPlantas] = useState(true);
  const [loadingChart, setLoadingChart] = useState(true);
  const [showEstado, setShowEstado] = useState(false);

  // Load plantas
  useEffect(() => {
    (async () => {
      setLoadingPlantas(true);
      const { data } = await supabase.from("plantas").select("*").order("nombre");
      const list = (data ?? []) as Planta[];
      setPlantas(list);
      setLoadingPlantas(false);
    })();
  }, []);

  // Load lecturas for chart range
  useEffect(() => {
    (async () => {
      setLoadingChart(true);
      const start = new Date(date);
      const end = new Date(date);
      if (mode === "day") {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
      } else {
        start.setDate(1); start.setHours(0, 0, 0, 0);
        end.setMonth(end.getMonth() + 1, 0); end.setHours(23, 59, 59, 999);
      }
      let q = supabase
        .from("generacion")
        .select("planta_id, ts, kwh_generados, potencia_kw")
        .gte("ts", start.toISOString())
        .lte("ts", end.toISOString())
        .order("ts", { ascending: true })
        .limit(5000);
      if (plantaSel !== "all") q = q.eq("planta_id", plantaSel);
      const { data } = await q;
      setLecturas((data ?? []) as any);
      setLoadingChart(false);
    })();
  }, [mode, date, plantaSel]);

  // Load realtime/latest per plant + today's kwh + month availability
  const refreshHealth = async () => {
    if (plantas.length === 0) return;
    const ids = plantas.map((p) => p.id);

    // Latest reading per plant — fetch last 24h then pick the latest per id
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: recent } = await supabase
      .from("generacion")
      .select("planta_id, ts, kwh_generados, potencia_kw")
      .in("planta_id", ids)
      .gte("ts", since)
      .order("ts", { ascending: false })
      .limit(1000);
    const lat: Record<string, Lectura> = {};
    for (const r of (recent ?? []) as any[]) {
      if (!lat[r.planta_id]) lat[r.planta_id] = r;
    }
    setLatest(lat);

    // Today kWh per plant
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const { data: tData } = await supabase
      .from("generacion")
      .select("planta_id, kwh_generados")
      .in("planta_id", ids)
      .gte("ts", today.toISOString())
      .limit(5000);
    const tmap: Record<string, number> = {};
    for (const r of (tData ?? []) as any[]) {
      tmap[r.planta_id] = (tmap[r.planta_id] ?? 0) + Number(r.kwh_generados);
    }
    setTodayKwh(tmap);

    // Month availability per plant — % of hours so far with potencia>0 over expected daytime hours
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const { data: mData } = await supabase
      .from("generacion")
      .select("planta_id, ts, potencia_kw")
      .in("planta_id", ids)
      .gte("ts", monthStart.toISOString())
      .limit(20000);
    const counts: Record<string, { ok: number; total: number }> = {};
    for (const r of (mData ?? []) as any[]) {
      const hr = new Date(r.ts).getHours();
      const inDaylight = hr >= 6 && hr <= 18;
      if (!inDaylight) continue;
      counts[r.planta_id] ??= { ok: 0, total: 0 };
      counts[r.planta_id].total++;
      if (Number(r.potencia_kw) > 0) counts[r.planta_id].ok++;
    }
    const av: Record<string, number> = {};
    for (const id of ids) {
      const c = counts[id];
      av[id] = c && c.total > 0 ? (c.ok / c.total) * 100 : 0;
    }
    setMonthAvail(av);
  };

  useEffect(() => { refreshHealth(); }, [plantas]);

  // Realtime + 60s refresh
  useEffect(() => {
    if (plantas.length === 0) return;
    const channel = supabase
      .channel("generacion-rt")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "generacion" },
        () => refreshHealth())
      .subscribe();
    const tick = setInterval(refreshHealth, 60000);
    return () => { supabase.removeChannel(channel); clearInterval(tick); };
  }, [plantas]);

  // Chart data
  const chartData = useMemo(() => {
    if (mode === "day") {
      const buckets = Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, "0")}:00`, kwh: 0 }));
      for (const r of lecturas) {
        const h = new Date(r.ts).getHours();
        buckets[h].kwh += Number(r.kwh_generados);
      }
      return buckets;
    }
    const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
    const buckets = Array.from({ length: days }, (_, i) => ({ label: String(i + 1), kwh: 0 }));
    for (const r of lecturas) {
      const d = new Date(r.ts).getDate() - 1;
      buckets[d].kwh += Number(r.kwh_generados);
    }
    return buckets;
  }, [lecturas, mode, date]);

  const kpis = useMemo(() => {
    const total = lecturas.reduce((s, r) => s + Number(r.kwh_generados), 0);
    const peak = lecturas.reduce((m, r) => Math.max(m, Number(r.potencia_kw)), 0);
    const visiblePlants = plantaSel === "all" ? plantas : plantas.filter((p) => p.id === plantaSel);
    const avAvg = visiblePlants.length
      ? visiblePlants.reduce((s, p) => s + (monthAvail[p.id] ?? 0), 0) / visiblePlants.length
      : 0;
    const active = visiblePlants.filter((p) => p.estado === "Operativa").length;
    return { total, peak, av: avAvg, active };
  }, [lecturas, plantas, monthAvail, plantaSel]);

  const statusOf = (p: Planta) => {
    if (p.estado === "Fuera de servicio") return { label: "Fuera de servicio", cls: "bg-destructive text-destructive-foreground" };
    if (p.estado === "Alerta") return { label: "Alerta", cls: "bg-warning text-warning-foreground" };
    const last = latest[p.id];
    if (!last) return { label: "Sin datos", cls: "bg-muted text-muted-foreground" };
    const mins = (Date.now() - new Date(last.ts).getTime()) / 60000;
    if (mins > 180) return { label: "Alerta", cls: "bg-warning text-warning-foreground" };
    return { label: "Operativa", cls: "bg-primary text-primary-foreground" };
  };

  const hasData = lecturas.length > 0;

  return (
    <AppLayout title="Plantas" subtitle="Monitoreo y generación en tiempo real">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <ToggleGroup type="single" value={mode} onValueChange={(v) => v && setMode(v as any)}>
          <ToggleGroupItem value="day">Por día</ToggleGroupItem>
          <ToggleGroupItem value="month">Por mes</ToggleGroupItem>
        </ToggleGroup>

        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" className={cn("justify-start text-left font-normal min-w-[200px]")}>
              <CalendarIcon className="mr-2 h-4 w-4" />
              {mode === "day"
                ? format(date, "PPP", { locale: es })
                : format(date, "LLLL yyyy", { locale: es })}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={(d) => d && setDate(d)}
              initialFocus
              className={cn("p-3 pointer-events-auto")}
            />
          </PopoverContent>
        </Popover>

        <Select value={plantaSel} onValueChange={setPlantaSel}>
          <SelectTrigger className="w-[220px]"><SelectValue placeholder="Planta" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las plantas</SelectItem>
            {plantas.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.nombre}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard label="Generación total" value={`${fmtNum(kpis.total)} kWh`} icon={<Zap className="h-4 w-4" />} loading={loadingChart} />
        <KpiCard label="Potencia pico" value={`${fmtNum(kpis.peak)} kW`} icon={<Activity className="h-4 w-4" />} loading={loadingChart} />
        <KpiCard label="Disponibilidad" value={`${fmtNum(kpis.av, 1)}%`} icon={<Gauge className="h-4 w-4" />} loading={loadingPlantas} />
        <KpiCard label="Plantas activas" value={`${kpis.active}`} icon={<MapPin className="h-4 w-4" />} loading={loadingPlantas} />
      </div>

      {/* Chart */}
      <Card className="mb-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Generación (kWh)</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingChart ? (
            <Skeleton className="w-full h-[280px]" />
          ) : !hasData ? (
            <div className="h-[280px] flex items-center justify-center text-sm text-muted-foreground">
              Sin datos para el período seleccionado
            </div>
          ) : (
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="label" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                    formatter={(v: any) => `${fmtNum(Number(v))} kWh`}
                  />
                  <Bar dataKey="kwh" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Plant health cards */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-foreground">Estado de plantas</h2>
        <Button variant="outline" size="sm" onClick={() => setShowEstado((v) => !v)}>
          {showEstado ? <><EyeOff className="h-4 w-4" /> Ocultar</> : <><Eye className="h-4 w-4" /> Mostrar</>}
        </Button>
      </div>
      {showEstado && (loadingPlantas ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-44 w-full" />)}
        </div>
      ) : plantas.length === 0 ? (
        <div className="text-sm text-muted-foreground p-8 text-center border border-dashed border-border rounded-lg">
          Sin plantas asignadas
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {plantas.map((p) => {
            const last = latest[p.id];
            const st = statusOf(p);
            return (
              <Card key={p.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{p.nombre}</CardTitle>
                      <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3" />{p.ubicacion ?? "—"}
                      </div>
                    </div>
                    <Badge className={st.cls}>{st.label}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <Row label="Potencia actual" value={last ? `${fmtNum(Number(last.potencia_kw), 1)} kW` : "—"} />
                  <Row label="Generación hoy" value={`${fmtNum(todayKwh[p.id] ?? 0)} kWh`} />
                  <Row label="Disponibilidad mes" value={`${fmtNum(monthAvail[p.id] ?? 0, 1)}%`} />
                  <Row label="Última lectura" value={last ? format(new Date(last.ts), "dd MMM HH:mm", { locale: es }) : "Sin datos"} muted />
                </CardContent>
              </Card>
            );
          })}
        </div>
      ))}

      {/* Asset topology map */}
      <div className="mt-6">
        <MapaActivos />
      </div>
    </AppLayout>
  );
}

const KpiCard = ({ label, value, icon, loading }: { label: string; value: string; icon: React.ReactNode; loading?: boolean }) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between text-muted-foreground text-xs uppercase tracking-wider">
        <span>{label}</span>
        {icon}
      </div>
      {loading
        ? <Skeleton className="h-7 w-24 mt-2" />
        : <div className="text-xl font-semibold text-foreground mt-1">{value}</div>}
    </CardContent>
  </Card>
);

const Row = ({ label, value, muted = false }: { label: string; value: string; muted?: boolean }) => (
  <div className="flex justify-between">
    <span className="text-muted-foreground">{label}</span>
    <span className={muted ? "text-muted-foreground" : "font-medium text-foreground"}>{value}</span>
  </div>
);
