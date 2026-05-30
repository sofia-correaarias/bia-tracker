import { useMemo, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useLiquidaciones } from "@/hooks/useLiquidaciones";
import { Liquidacion, tarifaIndexada, totalACobrar, Estado } from "@/lib/liquidacion";
import { fmtCOP, fmtNum, fmtPeriod } from "@/lib/format";
import { EstadoBadge } from "@/components/EstadoBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LiquidarModal } from "@/components/LiquidarModal";
import { printLiquidacion } from "@/lib/printLiquidacion";
import { Eye, Zap, Send } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const Liquidaciones = () => {
  const { data = [], isLoading } = useLiquidaciones();
  const [year, setYear] = useState("2027");
  const [estado, setEstado] = useState<string>("todos");
  const [promotor, setPromotor] = useState<string>("todos");
  const [active, setActive] = useState<Liquidacion | null>(null);
  const [open, setOpen] = useState(false);
  const { role } = useAuth();

  const sendForApproval = async (r: Liquidacion) => {
    const { data, error } = await supabase.rpc("notify_preliquidacion" as any, {
      _promotor: r.promotor, _fecha: r.fecha,
    });
    if (error) return toast.error(error.message);
    toast.success(`Preliquidación enviada (${data ?? 0} destinatario(s))`);
  };

  const promotores = useMemo(() => Array.from(new Set(data.map(d => d.promotor))), [data]);
  const years = useMemo(() => {
    const ys = Array.from(new Set(data.map(d => new Date(d.fecha).getUTCFullYear()))).sort();
    return ys.map(String);
  }, [data]);

  const rows = useMemo(() => data.filter(d => {
    if (new Date(d.fecha).getUTCFullYear() !== Number(year)) return false;
    if (estado !== "todos" && d.estado !== estado) return false;
    if (promotor !== "todos" && d.promotor !== promotor) return false;
    return true;
  }), [data, year, estado, promotor]);

  return (
    <AppLayout
      title="Liquidaciones"
      subtitle="Liquidación mensual por planta y promotor"
      actions={
        <>
          <Select value={promotor} onValueChange={setPromotor}>
            <SelectTrigger className="w-[160px]"><SelectValue placeholder="Promotor" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los promotores</SelectItem>
              {promotores.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={estado} onValueChange={setEstado}>
            <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos los estados</SelectItem>
              <SelectItem value="Proyectado">Proyectado</SelectItem>
              <SelectItem value="Pendiente">Pendiente</SelectItem>
              <SelectItem value="Liquidado">Liquidado</SelectItem>
            </SelectContent>
          </Select>
        </>
      }
    >
      <Tabs value={year} onValueChange={setYear} className="mb-5">
        <TabsList>
          {years.map(y => <TabsTrigger key={y} value={y}>{y}</TabsTrigger>)}
        </TabsList>
      </Tabs>

      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/60 text-muted-foreground text-xs uppercase tracking-wide">
                <th className="text-left px-4 py-3 font-semibold">ID</th>
                <th className="text-left px-4 py-3 font-semibold">Promotor</th>
                <th className="text-left px-4 py-3 font-semibold">Concepto</th>
                <th className="text-left px-4 py-3 font-semibold">Periodo</th>
                <th className="text-left px-4 py-3 font-semibold">Mes base</th>
                <th className="text-right px-4 py-3 font-semibold">IPP base</th>
                <th className="text-right px-4 py-3 font-semibold">IPP facturación</th>
                <th className="text-right px-4 py-3 font-semibold">Cantidad</th>
                <th className="text-right px-4 py-3 font-semibold">Tarifa base</th>
                <th className="text-right px-4 py-3 font-semibold">Tarifa indexada</th>
                <th className="text-center px-4 py-3 font-semibold">Estado</th>
                <th className="text-right px-4 py-3 font-semibold">Valor total</th>
                <th className="text-right px-4 py-3 font-semibold">Acción</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && (
                <tr><td colSpan={13} className="text-center py-12 text-muted-foreground">Cargando…</td></tr>
              )}
              {!isLoading && rows.length === 0 && (
                <tr><td colSpan={13} className="text-center py-12 text-muted-foreground">Sin registros</td></tr>
              )}
              {rows.map(r => {
                const ti = tarifaIndexada(r);
                return (
                  <tr key={r.id} className="border-t border-border hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{r.id.slice(0, 8)}</td>
                    <td className="px-4 py-3">{r.promotor}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.concepto}</td>
                    <td className="px-4 py-3 font-medium">{fmtPeriod(r.fecha)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{fmtPeriod(r.mes_base)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fmtNum(r.ipp_base, 2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fmtNum(r.ipp_facturacion, 4)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{fmtNum(r.cantidad_kwh, 2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">${fmtNum(r.tarifa_base, 2)}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">${fmtNum(ti, 4)}</td>
                    <td className="px-4 py-3 text-center"><EstadoBadge estado={r.estado} /></td>
                    <td className="px-4 py-3 text-right tabular-nums font-semibold">{fmtCOP(totalACobrar(r))}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex justify-end gap-1">
                        {r.estado === "Pendiente" ? (
                          <Button
                            size="sm"
                            className="bg-primary hover:bg-primary/90 h-8"
                            onClick={() => { setActive(r); setOpen(true); }}
                          >
                            <Zap className="h-3.5 w-3.5 mr-1" /> Liquidar
                          </Button>
                        ) : (
                          <Button
                            size="sm" variant="outline" className="h-8"
                            onClick={() => printLiquidacion(r, r.generacion_real_kwh ?? r.cantidad_kwh)}
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" /> Ver
                          </Button>
                        )}
                        {role === "admin" && (
                          <Button
                            size="sm" variant="outline" className="h-8"
                            onClick={() => sendForApproval(r)}
                            title="Enviar a aprobación del promotor"
                          >
                            <Send className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr className="bg-muted/40 border-t-2 border-border font-semibold">
                  <td className="px-4 py-3" colSpan={7}>Totales {year}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{fmtNum(rows.reduce((a, r) => a + r.cantidad_kwh, 0), 2)}</td>
                  <td colSpan={3}></td>
                  <td className="px-4 py-3 text-right tabular-nums text-primary">{fmtCOP(rows.reduce((a, r) => a + totalACobrar(r), 0))}</td>
                  <td colSpan={1}></td>
                </tr>
              </tfoot>
            )}

          </table>
        </div>
      </div>

      <LiquidarModal
        liq={active}
        open={open}
        onOpenChange={setOpen}
        onPrint={(l, real) => printLiquidacion(l, real)}
      />
    </AppLayout>
  );
};

export default Liquidaciones;
