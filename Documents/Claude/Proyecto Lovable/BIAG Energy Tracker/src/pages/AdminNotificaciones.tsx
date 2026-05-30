import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";

type Profile = { id: string; email: string; full_name: string | null; organization_name: string | null };

export default function AdminNotificaciones() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [sent, setSent] = useState<any[]>([]);
  const [target, setTarget] = useState("all_promotors");
  const [titulo, setTitulo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [prioridad, setPrioridad] = useState<"alta" | "media" | "baja">("media");
  const [sending, setSending] = useState(false);

  const load = async () => {
    const { data: ps } = await supabase.from("profiles").select("id, email, full_name, organization_name");
    setProfiles((ps ?? []) as any);
    const { data: ns } = await supabase
      .from("notificaciones").select("*").order("created_at", { ascending: false }).limit(100);
    setSent(ns ?? []);
  };
  useEffect(() => { load(); }, []);

  const orgs = Array.from(new Set(profiles.map((p) => p.organization_name).filter(Boolean) as string[]));

  const send = async () => {
    if (!titulo.trim() || !mensaje.trim()) return toast.error("Completa título y mensaje");
    setSending(true);

    let recipients: string[] = [];
    if (target === "all_promotors") {
      const { data } = await supabase.from("user_roles").select("user_id").eq("role", "promotor");
      recipients = (data ?? []).map((r: any) => r.user_id);
    } else if (target.startsWith("org:")) {
      const org = target.slice(4);
      recipients = profiles.filter((p) => p.organization_name === org).map((p) => p.id);
    } else if (target.startsWith("user:")) {
      recipients = [target.slice(5)];
    }

    if (recipients.length === 0) {
      setSending(false);
      return toast.error("Sin destinatarios");
    }

    const rows = recipients.map((uid) => ({
      user_id: uid, tipo: "informativa" as const, titulo, mensaje, prioridad,
    }));
    const { error } = await supabase.from("notificaciones").insert(rows);
    setSending(false);
    if (error) return toast.error(error.message);

    toast.success(`Enviada a ${recipients.length} usuario(s)`);
    setTitulo(""); setMensaje("");
    load();
  };

  return (
    <AppLayout title="Notificaciones (Admin)" subtitle="Enviar y auditar comunicaciones">
      <div className="grid grid-cols-1 lg:grid-cols-[420px_1fr] gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Nueva notificación</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1">
              <Label>Destinatario</Label>
              <Select value={target} onValueChange={setTarget}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_promotors">Todos los promotores</SelectItem>
                  {orgs.map((o) => <SelectItem key={`org:${o}`} value={`org:${o}`}>Organización: {o}</SelectItem>)}
                  {profiles.map((p) => (
                    <SelectItem key={`user:${p.id}`} value={`user:${p.id}`}>
                      Usuario: {p.full_name ?? p.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Título</Label>
              <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} />
            </div>
            <div className="space-y-1">
              <Label>Mensaje</Label>
              <Textarea value={mensaje} onChange={(e) => setMensaje(e.target.value)} rows={5} maxLength={1000} />
            </div>
            <div className="space-y-1">
              <Label>Prioridad</Label>
              <Select value={prioridad} onValueChange={(v) => setPrioridad(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="alta">Alta</SelectItem>
                  <SelectItem value="media">Media</SelectItem>
                  <SelectItem value="baja">Baja</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={send} disabled={sending} className="w-full">
              <Send className="h-4 w-4" /> {sending ? "Enviando…" : "Enviar"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Historial</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Destinatario</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Título</TableHead>
                  <TableHead>Leída</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sent.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Sin envíos</TableCell></TableRow>
                )}
                {sent.map((n) => {
                  const p = profiles.find((x) => x.id === n.user_id);
                  return (
                    <TableRow key={n.id}>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(n.created_at), { addSuffix: true, locale: es })}
                      </TableCell>
                      <TableCell className="text-sm">{p?.full_name ?? p?.email ?? "—"}</TableCell>
                      <TableCell><Badge variant="outline">{n.tipo}</Badge></TableCell>
                      <TableCell className="text-sm">{n.titulo}</TableCell>
                      <TableCell>
                        {n.leida
                          ? <Badge className="bg-primary text-primary-foreground">Leída</Badge>
                          : <Badge variant="secondary">Pendiente</Badge>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
