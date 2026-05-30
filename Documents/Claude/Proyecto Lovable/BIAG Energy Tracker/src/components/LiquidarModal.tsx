import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Liquidacion, tarifaIndexada, totalACobrar } from "@/lib/liquidacion";
import { fmtCOP, fmtNum, fmtPeriodLong } from "@/lib/format";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FileText, TrendingUp, TrendingDown } from "lucide-react";

export const LiquidarModal = ({
  liq, open, onOpenChange, onPrint,
}: {
  liq: Liquidacion | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onPrint: (l: Liquidacion, real: number) => void;
}) => {
  const qc = useQueryClient();
  const [real, setReal] = useState<string>("");
  const [saving, setSaving] = useState(false);

  if (!liq) return null;

  const realNum = parseFloat(real.replace(/\./g, "").replace(",", ".")) || 0;
  const ti = tarifaIndexada(liq);
  const totalContractual = totalACobrar(liq);
  const totalRealCop = ti * realNum;
  const diffKwh = realNum - liq.cantidad_kwh;
  const diffCop = totalRealCop - totalContractual;

  const handleConfirm = async () => {
    if (realNum <= 0) {
      toast.error("Ingresa la generación real en kWh");
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("liquidaciones")
      .update({ generacion_real_kwh: realNum, estado: "Liquidado" })
      .eq("id", liq.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Liquidación registrada");
    qc.invalidateQueries({ queryKey: ["liquidaciones"] });
    onOpenChange(false);
    setReal("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl">Liquidar mes — {fmtPeriodLong(liq.fecha)}</DialogTitle>
          <p className="text-sm text-muted-foreground">{liq.grupo} · {liq.promotor}</p>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4 py-4">
          <div className="rounded-lg border border-border p-4 bg-muted/40">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">IPP Base</div>
            <div className="text-lg font-semibold mt-1">{fmtNum(liq.ipp_base, 2)}</div>
          </div>
          <div className="rounded-lg border border-border p-4 bg-muted/40">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">IPP Facturación</div>
            <div className="text-lg font-semibold mt-1">{fmtNum(liq.ipp_facturacion, 4)}</div>
          </div>
          <div className="rounded-lg border border-border p-4 bg-muted/40">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">Tarifa base</div>
            <div className="text-lg font-semibold mt-1">${fmtNum(liq.tarifa_base, 2)} /kWh</div>
          </div>
          <div className="rounded-lg border border-primary/30 p-4 bg-primary-soft">
            <div className="text-xs text-primary-soft-foreground uppercase tracking-wide">Tarifa indexada</div>
            <div className="text-lg font-semibold mt-1 text-primary-soft-foreground">${fmtNum(ti, 4)} /kWh</div>
          </div>
        </div>

        <div className="space-y-3">
          <div>
            <Label htmlFor="real" className="text-sm font-medium">Generación real (kWh)</Label>
            <Input
              id="real"
              value={real}
              onChange={(e) => setReal(e.target.value)}
              placeholder={`Contractual: ${fmtNum(liq.cantidad_kwh, 2)}`}
              className="mt-1.5 text-lg font-mono h-12"
              autoFocus
            />
          </div>

          {realNum > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border p-4">
                <div className="text-xs text-muted-foreground">Total contractual</div>
                <div className="text-base font-semibold mt-1">{fmtCOP(totalContractual)}</div>
                <div className="text-xs text-muted-foreground mt-1">{fmtNum(liq.cantidad_kwh, 2)} kWh</div>
              </div>
              <div className="rounded-lg border border-primary/40 p-4 bg-primary/5">
                <div className="text-xs text-primary font-medium">Total real a cobrar</div>
                <div className="text-base font-bold mt-1 text-primary">{fmtCOP(totalRealCop)}</div>
                <div className="text-xs text-muted-foreground mt-1">{fmtNum(realNum, 2)} kWh</div>
              </div>
              <div className="col-span-2 flex items-center gap-4 px-4 py-3 rounded-lg bg-muted">
                {diffCop >= 0 ? <TrendingUp className="h-4 w-4 text-primary" /> : <TrendingDown className="h-4 w-4 text-destructive" />}
                <div className="text-sm">
                  <span className="text-muted-foreground">Diferencia: </span>
                  <span className={diffCop >= 0 ? "font-semibold text-primary" : "font-semibold text-destructive"}>
                    {diffKwh >= 0 ? "+" : ""}{fmtNum(diffKwh, 2)} kWh · {diffCop >= 0 ? "+" : ""}{fmtCOP(Math.abs(diffCop)).replace("$", diffCop < 0 ? "-$" : "$")}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" onClick={() => onPrint(liq, realNum || liq.cantidad_kwh)}>
            <FileText className="h-4 w-4 mr-1.5" /> Generar documento
          </Button>
          <Button onClick={handleConfirm} disabled={saving} className="bg-primary hover:bg-primary/90">
            {saving ? "Guardando…" : "Confirmar liquidación"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
