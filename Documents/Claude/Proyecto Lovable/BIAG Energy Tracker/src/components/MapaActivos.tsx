import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sun, Wind, Droplet, MapPin } from "lucide-react";

type Planta = {
  id: string;
  nombre: string;
  promotor: string;
  latitud: number | null;
  longitud: number | null;
  potencia_instalada_kw: number | null;
  tipo: "solar" | "eolica" | "hidraulica" | string;
  municipio: string | null;
  provincia: string | null;
  estado: string;
};

const COLOR = {
  operativa: "hsl(158 100% 38%)",
  alerta: "hsl(38 92% 50%)",
  fuera: "hsl(0 84% 60%)",
} as const;

const normEstado = (e: string) => {
  const s = e?.toLowerCase().split(" ").join("_");
  if (s.startsWith("oper")) return "operativa";
  if (s.startsWith("aler")) return "alerta";
  return "fuera";
};

const ICON_EMOJI = { solar: "☀️", eolica: "💨", hidraulica: "💧" } as const;

const buildIcon = (estado: string, tipo: string) => {
  const k = normEstado(estado);
  const color = COLOR[k];
  const emoji = (ICON_EMOJI as any)[tipo] ?? "⚡";
  return L.divIcon({
    className: "biag-marker",
    html: `<div style="
      width:34px;height:34px;border-radius:50%;
      background:${color};
      box-shadow:0 2px 8px rgba(0,0,0,.3);
      border:3px solid #fff;
      display:flex;align-items:center;justify-content:center;
      font-size:16px;line-height:1;">${emoji}</div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
};

const fmtNum = (n: number) =>
  new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 }).format(n);

export const MapaActivos = () => {
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from("plantas")
        .select("id, nombre, promotor, latitud, longitud, potencia_instalada_kw, tipo, municipio, provincia, estado")
        .order("nombre");
      setPlantas((data ?? []) as Planta[]);
      setLoading(false);
    })();
  }, []);

  const withCoords = useMemo(
    () => plantas.filter((p) => p.latitud != null && p.longitud != null),
    [plantas],
  );

  const flyTo = (p: Planta) => {
    if (mapRef.current && p.latitud != null && p.longitud != null) {
      mapRef.current.flyTo([p.latitud, p.longitud], 10, { duration: 0.8 });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Mapa de Activos</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="w-full h-[500px]" />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
            {/* Map */}
            <div className="rounded-lg overflow-hidden border border-border" style={{ height: 500 }}>
              <MapContainer
                center={[4.5, -74.1]}
                zoom={6}
                style={{ height: "100%", width: "100%" }}
                ref={(m) => { if (m) mapRef.current = m; }}
                scrollWheelZoom
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {withCoords.map((p) => (
                  <Marker
                    key={p.id}
                    position={[p.latitud!, p.longitud!]}
                    icon={buildIcon(p.estado, p.tipo)}
                  >
                    <Popup>
                      <div className="text-sm space-y-1 min-w-[180px]">
                        <div className="font-semibold text-base">{p.nombre}</div>
                        <div className="text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {[p.municipio, p.provincia].filter(Boolean).join(", ") || "—"}
                        </div>
                        <div><b>Potencia:</b> {fmtNum(Number(p.potencia_instalada_kw ?? 0))} kW</div>
                        <div><b>Tipo:</b> {p.tipo}</div>
                        <div><b>Estado:</b> {p.estado}</div>
                        <div><b>Promotor:</b> {p.promotor}</div>
                      </div>
                    </Popup>
                  </Marker>
                ))}
              </MapContainer>
            </div>

            {/* Side list */}
            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {withCoords.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center p-6 border border-dashed rounded-lg">
                  Sin plantas con coordenadas
                </div>
              ) : (
                withCoords.map((p) => {
                  const k = normEstado(p.estado);
                  const dotColor = COLOR[k];
                  return (
                    <button
                      key={p.id}
                      onClick={() => flyTo(p)}
                      className="w-full text-left p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">{(ICON_EMOJI as any)[p.tipo] ?? "⚡"}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">{p.nombre}</div>
                          <div className="text-xs text-muted-foreground truncate">
                            {[p.municipio, p.provincia].filter(Boolean).join(", ")}
                          </div>
                        </div>
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ background: dotColor }}
                        />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: COLOR.operativa }} /> Operativa
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: COLOR.alerta }} /> Alerta
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full" style={{ background: COLOR.fuera }} /> Fuera de servicio
          </div>
          <span className="text-border">|</span>
          <div className="flex items-center gap-1.5"><Sun className="h-3 w-3" /> ☀️ Solar</div>
          <div className="flex items-center gap-1.5"><Wind className="h-3 w-3" /> 💨 Eólica</div>
          <div className="flex items-center gap-1.5"><Droplet className="h-3 w-3" /> 💧 Hidráulica</div>
        </div>
      </CardContent>
    </Card>
  );
};
