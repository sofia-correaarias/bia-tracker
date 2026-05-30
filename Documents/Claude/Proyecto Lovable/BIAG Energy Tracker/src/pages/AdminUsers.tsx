import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Factory } from "lucide-react";

type Row = {
  id: string;
  email: string;
  full_name: string | null;
  organization_name: string | null;
  is_active: boolean;
  role: "admin" | "promotor" | null;
};

type Planta = {
  id: string;
  nombre: string;
  promotor: string;
  municipio: string | null;
};

export default function AdminUsers() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    email: "", password: "", full_name: "", organization_name: "",
  });

  // Plant assignment dialog
  const [plantDialogUser, setPlantDialogUser] = useState<Row | null>(null);
  const [allPlantas, setAllPlantas] = useState<Planta[]>([]);
  const [selectedPlantIds, setSelectedPlantIds] = useState<Set<string>>(new Set());
  const [savingPlants, setSavingPlants] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data: profiles } = await supabase.from("profiles").select("*").order("created_at");
    const { data: roles } = await supabase.from("user_roles").select("user_id, role");
    const map = new Map(roles?.map((r: any) => [r.user_id, r.role]) ?? []);
    setRows(
      (profiles ?? []).map((p: any) => ({ ...p, role: map.get(p.id) ?? null })),
    );
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const toggleActive = async (r: Row) => {
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: !r.is_active })
      .eq("id", r.id);
    if (error) return toast.error(error.message);
    toast.success(!r.is_active ? "Cuenta activada" : "Cuenta desactivada");
    load();
  };

  const createPromotor = async () => {
    if (!form.email || !form.password || !form.full_name || !form.organization_name) {
      return toast.error("Completa todos los campos");
    }
    setSaving(true);
    const { data, error } = await supabase.functions.invoke("create-promotor", {
      body: { ...form, role: "promotor" },
    });
    setSaving(false);
    if (error || (data as any)?.error) {
      return toast.error((data as any)?.error?.toString?.() ?? error?.message ?? "Error");
    }
    toast.success("Promotor creado");
    setForm({ email: "", password: "", full_name: "", organization_name: "" });
    setOpen(false);
    load();
  };

  const openPlantDialog = async (r: Row) => {
    if (!r.organization_name) {
      return toast.error("El usuario no tiene organización asignada");
    }
    setPlantDialogUser(r);
    const { data, error } = await supabase
      .from("plantas")
      .select("id, nombre, promotor, municipio")
      .order("nombre");
    if (error) return toast.error(error.message);
    const list = (data ?? []) as Planta[];
    setAllPlantas(list);
    setSelectedPlantIds(
      new Set(list.filter((p) => p.promotor === r.organization_name).map((p) => p.id)),
    );
  };

  const togglePlant = (id: string) => {
    setSelectedPlantIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const savePlantAssignment = async () => {
    if (!plantDialogUser?.organization_name) return;
    const org = plantDialogUser.organization_name;
    setSavingPlants(true);

    const toAssign = allPlantas.filter(
      (p) => selectedPlantIds.has(p.id) && p.promotor !== org,
    );
    const toUnassign = allPlantas.filter(
      (p) => !selectedPlantIds.has(p.id) && p.promotor === org,
    );

    try {
      if (toAssign.length) {
        const { error } = await supabase
          .from("plantas")
          .update({ promotor: org })
          .in("id", toAssign.map((p) => p.id));
        if (error) throw error;
      }
      if (toUnassign.length) {
        const { error } = await supabase
          .from("plantas")
          .update({ promotor: "Sin asignar" })
          .in("id", toUnassign.map((p) => p.id));
        if (error) throw error;
      }
      toast.success("Plantas actualizadas");
      setPlantDialogUser(null);
    } catch (e: any) {
      toast.error(e.message ?? "Error al guardar");
    } finally {
      setSavingPlants(false);
    }
  };

  return (
    <AppLayout
      title="Usuarios"
      subtitle="Gestión de cuentas y permisos"
      actions={
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4" /> Nuevo promotor</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Crear cuenta de promotor</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1">
                <Label>Email</Label>
                <Input type="email" value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Contraseña</Label>
                <Input type="text" value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Nombre completo</Label>
                <Input value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="space-y-1">
                <Label>Organización (debe coincidir con el campo "promotor" de los datos)</Label>
                <Input value={form.organization_name}
                  onChange={(e) => setForm({ ...form, organization_name: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button onClick={createPromotor} disabled={saving}>
                {saving ? "Creando…" : "Crear"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      }
    >
      <div className="bg-card border border-border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Email</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Organización</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Plantas</TableHead>
              <TableHead className="text-right">Activo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Cargando…</TableCell></TableRow>
            )}
            {!loading && rows.length === 0 && (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">Sin usuarios</TableCell></TableRow>
            )}
            {rows.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="font-medium">{r.email}</TableCell>
                <TableCell>{r.full_name ?? "—"}</TableCell>
                <TableCell>{r.organization_name ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={r.role === "admin" ? "default" : "secondary"}>
                    {r.role ?? "—"}
                  </Badge>
                </TableCell>
                <TableCell>
                  {r.role === "promotor" ? (
                    <Button variant="outline" size="sm" onClick={() => openPlantDialog(r)}>
                      <Factory className="h-3.5 w-3.5" /> Asignar
                    </Button>
                  ) : (
                    <span className="text-muted-foreground text-sm">—</span>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Switch checked={r.is_active} onCheckedChange={() => toggleActive(r)} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!plantDialogUser} onOpenChange={(v) => !v && setPlantDialogUser(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Plantas de {plantDialogUser?.organization_name}
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[400px] overflow-y-auto space-y-1">
            {allPlantas.length === 0 && (
              <div className="text-sm text-muted-foreground text-center py-6">
                No hay plantas. Crea plantas desde la sección "Plantas".
              </div>
            )}
            {allPlantas.map((p) => {
              const checked = selectedPlantIds.has(p.id);
              const ownedByOther =
                p.promotor && p.promotor !== plantDialogUser?.organization_name && p.promotor !== "Sin asignar";
              return (
                <label
                  key={p.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-muted cursor-pointer"
                >
                  <Checkbox checked={checked} onCheckedChange={() => togglePlant(p.id)} />
                  <div className="flex-1">
                    <div className="text-sm font-medium">{p.nombre}</div>
                    <div className="text-xs text-muted-foreground">
                      {p.municipio ?? "—"} {ownedByOther && `· actualmente: ${p.promotor}`}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setPlantDialogUser(null)}>Cancelar</Button>
            <Button onClick={savePlantAssignment} disabled={savingPlants}>
              {savingPlants ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
