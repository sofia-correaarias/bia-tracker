import { Estado } from "@/lib/liquidacion";
import { cn } from "@/lib/utils";

const styles: Record<Estado, string> = {
  Proyectado: "bg-info/10 text-info border-info/20",
  Pendiente: "bg-warning/10 text-warning border-warning/30",
  Liquidado: "bg-primary/10 text-primary border-primary/30",
};

export const EstadoBadge = ({ estado }: { estado: Estado }) => (
  <span className={cn(
    "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border",
    styles[estado],
  )}>
    <span className={cn("h-1.5 w-1.5 rounded-full",
      estado === "Proyectado" && "bg-info",
      estado === "Pendiente" && "bg-warning",
      estado === "Liquidado" && "bg-primary",
    )} />
    {estado}
  </span>
);
