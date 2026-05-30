import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { useNotifications, Notif } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, AlertTriangle, Info, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

const TYPE_META = {
  preliquidacion: { icon: FileText, label: "Preliquidación", cls: "bg-info text-info-foreground" },
  desviacion_generacion: { icon: AlertTriangle, label: "Generación", cls: "bg-warning text-warning-foreground" },
  informativa: { icon: Info, label: "Informativa", cls: "bg-secondary text-secondary-foreground" },
} as const;

export default function Notificaciones() {
  const { items, loading, unreadCount, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const filtered = items.filter((n) => {
    if (filter === "all") return true;
    if (filter === "unread") return !n.leida;
    return n.tipo === filter;
  });

  const onClick = (n: Notif) => {
    setExpanded(expanded === n.id ? null : n.id);
    if (!n.leida) markRead(n.id);
  };

  return (
    <AppLayout
      title="Notificaciones"
      subtitle={unreadCount > 0 ? `${unreadCount} sin leer` : "Todo al día"}
      actions={
        <Button variant="outline" onClick={markAllRead} disabled={unreadCount === 0}>
          <CheckCheck className="h-4 w-4" /> Marcar todas como leídas
        </Button>
      }
    >
      <Tabs value={filter} onValueChange={setFilter} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">Todas</TabsTrigger>
          <TabsTrigger value="unread">
            No leídas {unreadCount > 0 && <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-destructive text-destructive-foreground text-[10px]">{unreadCount}</span>}
          </TabsTrigger>
          <TabsTrigger value="preliquidacion">Preliquidación</TabsTrigger>
          <TabsTrigger value="desviacion_generacion">Generación</TabsTrigger>
          <TabsTrigger value="informativa">Informativas</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="space-y-2">
        {loading && <div className="text-sm text-muted-foreground p-6 text-center">Cargando…</div>}
        {!loading && filtered.length === 0 && (
          <div className="text-sm text-muted-foreground p-10 text-center border border-dashed border-border rounded-lg">
            Sin notificaciones
          </div>
        )}
        {filtered.map((n) => {
          const meta = TYPE_META[n.tipo];
          const Icon = meta.icon;
          const isOpen = expanded === n.id;
          return (
            <button
              key={n.id}
              onClick={() => onClick(n)}
              className={`w-full text-left p-4 border rounded-lg transition-colors ${
                n.leida ? "bg-card border-border" : "bg-primary-soft/30 border-primary/20"
              } hover:bg-muted/40`}
            >
              <div className="flex items-start gap-3">
                <div className={`h-9 w-9 rounded-md flex items-center justify-center shrink-0 ${meta.cls}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    {!n.leida && <span className="h-2 w-2 rounded-full bg-destructive shrink-0" />}
                    <div className="font-medium text-sm text-foreground truncate flex-1">{n.titulo}</div>
                    {n.prioridad === "alta" && <Badge variant="destructive" className="text-[10px]">Alta</Badge>}
                  </div>
                  <p className={`text-sm text-muted-foreground mt-1 ${isOpen ? "whitespace-pre-line" : "line-clamp-1"}`}>
                    {n.mensaje}
                  </p>
                  <div className="text-xs text-muted-foreground mt-2 flex items-center gap-2">
                    <span>{formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: es })}</span>
                    <span>·</span>
                    <span>{meta.label}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </AppLayout>
  );
}
