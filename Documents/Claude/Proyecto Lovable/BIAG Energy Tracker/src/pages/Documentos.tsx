import { useEffect, useMemo, useState, useRef } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  Folder, FolderPlus, Upload, ChevronRight, Home, FileText,
  Download, Trash2, Factory,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type Planta = { id: string; nombre: string; promotor: string };
type Carpeta = { id: string; planta_id: string; parent_id: string | null; nombre: string; es_default: boolean };
type Archivo = { name: string; path: string; size: number; updated_at: string };

export default function Documentos() {
  const [plantas, setPlantas] = useState<Planta[]>([]);
  const [carpetas, setCarpetas] = useState<Carpeta[]>([]);
  const [plantaId, setPlantaId] = useState<string | null>(null);
  const [stack, setStack] = useState<Carpeta[]>([]); // breadcrumb dentro de la planta
  const [archivos, setArchivos] = useState<Archivo[]>([]);
  const [loading, setLoading] = useState(true);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const currentFolder = stack[stack.length - 1] ?? null;

  const loadAll = async () => {
    setLoading(true);
    const [{ data: ps }, { data: cs }] = await Promise.all([
      supabase.from("plantas").select("id, nombre, promotor").order("nombre"),
      supabase.from("planta_carpetas").select("*").order("es_default", { ascending: false }).order("nombre"),
    ]);
    setPlantas((ps ?? []) as Planta[]);
    setCarpetas((cs ?? []) as Carpeta[]);
    setLoading(false);
  };

  useEffect(() => { loadAll(); }, []);

  const loadFiles = async () => {
    if (!plantaId || !currentFolder) { setArchivos([]); return; }
    const prefix = `${plantaId}/${currentFolder.id}`;
    const { data, error } = await supabase.storage.from("planta-docs").list(prefix, {
      limit: 200, sortBy: { column: "updated_at", order: "desc" },
    });
    if (error) { toast.error(error.message); return; }
    setArchivos((data ?? []).filter((f: any) => f.name && !f.name.startsWith(".")).map((f: any) => ({
      name: f.name,
      path: `${prefix}/${f.name}`,
      size: f.metadata?.size ?? 0,
      updated_at: f.updated_at ?? f.created_at,
    })));
  };

  useEffect(() => { loadFiles(); }, [plantaId, currentFolder?.id]);

  const subfolders = useMemo(() => {
    if (!plantaId) return [];
    return carpetas.filter((c) => c.planta_id === plantaId && c.parent_id === (currentFolder?.id ?? null));
  }, [carpetas, plantaId, currentFolder?.id]);

  const enterPlanta = (id: string) => { setPlantaId(id); setStack([]); };
  const enterFolder = (c: Carpeta) => setStack([...stack, c]);
  const goBreadcrumb = (i: number) => setStack(stack.slice(0, i));
  const goPlantas = () => { setPlantaId(null); setStack([]); setArchivos([]); };

  const createFolder = async () => {
    if (!newFolderName.trim() || !plantaId) return;
    const { error } = await supabase.from("planta_carpetas").insert({
      planta_id: plantaId,
      parent_id: currentFolder?.id ?? null,
      nombre: newFolderName.trim(),
      es_default: false,
    });
    if (error) return toast.error(error.message);
    toast.success("Subcarpeta creada");
    setNewFolderName(""); setNewFolderOpen(false);
    loadAll();
  };

  const deleteFolder = async (c: Carpeta) => {
    if (c.es_default) return toast.error("No se puede eliminar una carpeta por defecto");
    if (!confirm(`¿Eliminar la carpeta "${c.nombre}" y todo su contenido?`)) return;
    // borrar archivos en storage bajo este prefix
    const prefix = `${c.planta_id}/${c.id}`;
    const { data: list } = await supabase.storage.from("planta-docs").list(prefix, { limit: 1000 });
    if (list && list.length) {
      await supabase.storage.from("planta-docs").remove(list.map((f: any) => `${prefix}/${f.name}`));
    }
    const { error } = await supabase.from("planta_carpetas").delete().eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Carpeta eliminada");
    loadAll();
  };

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length || !plantaId || !currentFolder) return;
    for (const f of files) {
      if (f.type !== "application/pdf") { toast.error(`${f.name}: solo PDF`); continue; }
      const path = `${plantaId}/${currentFolder.id}/${Date.now()}-${f.name}`;
      const { error } = await supabase.storage.from("planta-docs").upload(path, f, {
        contentType: "application/pdf", upsert: false,
      });
      if (error) toast.error(`${f.name}: ${error.message}`);
    }
    toast.success("Archivos subidos");
    loadFiles();
  };

  const download = async (a: Archivo) => {
    const { data, error } = await supabase.storage.from("planta-docs").createSignedUrl(a.path, 60);
    if (error || !data) return toast.error(error?.message ?? "Error");
    window.open(data.signedUrl, "_blank");
  };

  const deleteFile = async (a: Archivo) => {
    if (!confirm(`¿Eliminar "${displayName(a.name)}"?`)) return;
    const { error } = await supabase.storage.from("planta-docs").remove([a.path]);
    if (error) return toast.error(error.message);
    toast.success("Archivo eliminado");
    loadFiles();
  };

  const currentPlanta = plantas.find((p) => p.id === plantaId);

  return (
    <AppLayout title="Documentos" subtitle="Contratos y documentación por planta">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm mb-4 flex-wrap">
        <button onClick={goPlantas} className="flex items-center gap-1 text-muted-foreground hover:text-foreground">
          <Home className="h-3.5 w-3.5" /> Plantas
        </button>
        {currentPlanta && (
          <>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            <button onClick={() => setStack([])} className="text-muted-foreground hover:text-foreground font-medium">
              {currentPlanta.nombre}
            </button>
          </>
        )}
        {stack.map((c, i) => (
          <span key={c.id} className="flex items-center gap-2">
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            <button onClick={() => goBreadcrumb(i + 1)} className="text-muted-foreground hover:text-foreground">
              {c.nombre}
            </button>
          </span>
        ))}
      </div>

      {loading ? (
        <div className="text-sm text-muted-foreground">Cargando…</div>
      ) : !plantaId ? (
        // Lista de plantas
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {plantas.length === 0 && (
            <div className="col-span-full text-center text-muted-foreground py-12">Sin plantas asignadas</div>
          )}
          {plantas.map((p) => (
            <Card
              key={p.id}
              onClick={() => enterPlanta(p.id)}
              className="p-5 cursor-pointer hover:border-primary hover:shadow-md transition-all group"
            >
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Factory className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{p.nombre}</div>
                  <div className="text-xs text-muted-foreground truncate">{p.promotor}</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        // Vista de carpeta
        <div className="space-y-4">
          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setNewFolderOpen(true)}>
              <FolderPlus className="h-4 w-4" /> Nueva subcarpeta
            </Button>
            {currentFolder && (
              <>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={onUpload}
                />
                <Button size="sm" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-4 w-4" /> Subir PDF
                </Button>
              </>
            )}
          </div>

          {/* Subcarpetas */}
          {subfolders.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Carpetas</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {subfolders.map((c) => (
                  <Card key={c.id} className="p-4 flex items-center gap-3 group hover:border-primary transition-colors">
                    <button
                      onClick={() => enterFolder(c)}
                      className="flex items-center gap-3 flex-1 min-w-0 text-left"
                    >
                      <Folder className="h-5 w-5 text-primary shrink-0" />
                      <span className="font-medium truncate">{c.nombre}</span>
                      {c.es_default && <Badge variant="secondary" className="text-[10px]">por defecto</Badge>}
                    </button>
                    {!c.es_default && (
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100"
                        onClick={() => deleteFolder(c)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Archivos */}
          {currentFolder && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Archivos</div>
              {archivos.length === 0 ? (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  Sin archivos en esta carpeta. Sube un PDF para empezar.
                </Card>
              ) : (
                <div className="space-y-2">
                  {archivos.map((a) => (
                    <Card key={a.path} className="p-3 flex items-center gap-3">
                      <FileText className="h-5 w-5 text-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="font-medium truncate text-sm">{displayName(a.name)}</div>
                        <div className="text-xs text-muted-foreground">
                          {fmtSize(a.size)} · {a.updated_at && formatDistanceToNow(new Date(a.updated_at), { addSuffix: true, locale: es })}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => download(a)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => deleteFile(a)}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {!currentFolder && subfolders.length === 0 && (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Esta planta aún no tiene carpetas.
            </Card>
          )}
        </div>
      )}

      <Dialog open={newFolderOpen} onOpenChange={setNewFolderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva subcarpeta</DialogTitle>
          </DialogHeader>
          <Input
            placeholder="Nombre de la carpeta"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && createFolder()}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewFolderOpen(false)}>Cancelar</Button>
            <Button onClick={createFolder}>Crear</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}

function displayName(name: string) {
  // remove the leading timestamp- prefix used at upload
  const m = name.match(/^\d{10,}-(.+)$/);
  return m ? m[1] : name;
}
function fmtSize(b: number) {
  if (!b) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}
