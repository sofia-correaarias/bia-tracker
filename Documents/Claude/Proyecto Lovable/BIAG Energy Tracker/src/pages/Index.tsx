import { useMemo } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useLiquidaciones } from "@/hooks/useLiquidaciones";
import { totalACobrar, tarifaIndexada } from "@/lib/liquidacion";
import { fmtCOP, fmtNum, fmtPeriod } from "@/lib/format";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, LineChart, Line } from "recharts";
import { Zap, DollarSign, TrendingUp, CalendarClock } from "lucide-react";
import { Link } from "react-router-dom";

const Kpi = ({ icon: Icon, label, value, sub, accent }: any) => (
  <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
    <div className="flex items-start justify-between">
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="text-2xl font-bold mt-2 tabular-nums tracking-tight">{value}</div>
        {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
      </div>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accent ?? "bg-primary-soft text-primary"}`}>
        <Icon className="h-5 w-5" />
      </div>
    </div>
  </div>
);

const Index = () => {
  const { data = [] } = useLiquidaciones();

  const totalKwh = data.reduce((a, r) => a + r.cantidad_kwh, 0);
  const totalCop = data.reduce((a, r) => a + totalACobrar(r), 0);
  const avgIpp = data.length ? data.reduce((a, r) => a + r.ipp_facturacion, 0) / data.length : 0;
  const next = data.find(r => r.estado === "Pendiente");

  const byYear = useMemo(() => {
    const acc: Record<string, { year: string; kwh: number; total: number }> = {};
    data.forEach(r => {
      const y = String(new Date(r.fecha).getUTCFullYear());
      acc[y] ??= { year: y, kwh: 0, total: 0 };
      acc[y].kwh += r.cantidad_kwh;
      acc[y].total += totalACobrar(r);
    });
    return Object.values(acc).sort((a, b) => a.year.localeCompare(b.year));
  }, [data]);

  const ippTrend = useMemo(() => data.map(r => ({
    period: fmtPeriod(r.fecha),
    ipp: r.ipp_facturacion,
    tarifa: tarifaIndexada(r),
  })), [data]);

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Resumen contractual y operativo · La Ceiba — El Trejo"
    >
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Kpi icon={Zap} label="kWh contractuales" value={fmtNum(totalKwh, 0)} sub="2027 – 2030" />
        <Kpi icon={DollarSign} label="Total contractual" value={fmtCOP(totalCop)} sub="Suma de todos los períodos" accent="bg-primary text-primary-foreground" />
        <Kpi icon={TrendingUp} label="IPP Facturación promedio" value={fmtNum(avgIpp, 2)} sub="Media móvil 48 meses" />
        <Kpi
          icon={CalendarClock}
          label="Próximo período"
          value={next ? fmtPeriod(next.fecha) : "—"}
          sub={next ? `${fmtCOP(totalACobrar(next))} contractual` : "Todo liquidado"}
          accent="bg-warning/10 text-warning"
        />
      </div>

      <Tabs defaultValue="resumen">
        <TabsList>
          <TabsTrigger value="resumen">Resumen contractual</TabsTrigger>
          <TabsTrigger value="anio">Por año</TabsTrigger>
          <TabsTrigger value="horaria">Generación horaria</TabsTrigger>
          <TabsTrigger value="liquidar" asChild>
            <Link to="/liquidaciones">Liquidar mes</Link>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="resumen" className="mt-5">
          <div className="grid grid-cols-3 gap-5">
            <div className="col-span-2 bg-card border border-border rounded-xl p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Total a cobrar por año</h3>
                  <p className="text-xs text-muted-foreground">Proyección contractual indexada</p>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byYear} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="year" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1e9).toFixed(1)}B`} />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted))" }}
                    contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }}
                    formatter={(v: number) => fmtCOP(v)}
                  />
                  <Bar dataKey="total" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-card border border-border rounded-xl p-5 shadow-sm">
              <h3 className="font-semibold mb-1">Tendencia IPP</h3>
              <p className="text-xs text-muted-foreground mb-4">IPP de facturación mensual</p>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={ippTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="period" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} axisLine={false} tickLine={false} interval={5} />
                  <YAxis domain={["auto", "auto"]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                  <Line type="monotone" dataKey="ipp" stroke="hsl(var(--primary))" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
              <div className="mt-4 max-h-56 overflow-y-auto border-t border-border">
                <table className="w-full text-xs">
                  <thead className="text-muted-foreground">
                    <tr><th className="text-left py-2">Período</th><th className="text-right">IPP Fact.</th></tr>
                  </thead>
                  <tbody>
                    {ippTrend.map(r => (
                      <tr key={r.period} className="border-t border-border/60">
                        <td className="py-1.5">{r.period}</td>
                        <td className="text-right tabular-nums">{fmtNum(r.ipp, 4)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="anio" className="mt-5">
          <div className="grid grid-cols-4 gap-4">
            {byYear.map(y => (
              <div key={y.year} className="bg-card border border-border rounded-xl p-5 shadow-sm">
                <div className="text-xs font-medium uppercase text-muted-foreground">Año {y.year}</div>
                <div className="text-2xl font-bold mt-2 tabular-nums">{fmtCOP(y.total)}</div>
                <div className="text-xs text-muted-foreground mt-1">{fmtNum(y.kwh, 0)} kWh</div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="horaria" className="mt-5">
          <div className="bg-card border border-border rounded-xl p-10 text-center text-muted-foreground">
            Próximamente — análisis de generación horaria
          </div>
        </TabsContent>
      </Tabs>
    </AppLayout>
  );
};

export default Index;
