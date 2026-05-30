import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SEED_PASSWORD = "Biag2026!";

const USERS = [
  { email: "admin@biag.app", full_name: "Administrador BIAG", role: "admin", organization_name: null },
  { email: "evolti@biag.app", full_name: "Evolti", role: "promotor", organization_name: "Evolti" },
  { email: "hybrytec@biag.app", full_name: "Hybrytec", role: "promotor", organization_name: "Hybrytec" },
  { email: "eltrejo@biag.app", full_name: "El Trejo", role: "promotor", organization_name: "El Trejo" },
];

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const results: any[] = [];

  for (const u of USERS) {
    // Check if user exists
    const { data: list } = await admin.auth.admin.listUsers();
    let userId = list?.users?.find((x) => x.email === u.email)?.id;

    if (!userId) {
      const { data: created, error } = await admin.auth.admin.createUser({
        email: u.email,
        password: SEED_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: u.full_name, organization_name: u.organization_name },
      });
      if (error) {
        results.push({ email: u.email, error: error.message });
        continue;
      }
      userId = created.user!.id;
    }

    // Upsert profile (in case trigger missed metadata)
    await admin.from("profiles").upsert({
      id: userId,
      email: u.email,
      full_name: u.full_name,
      organization_name: u.organization_name,
      is_active: true,
    });

    // Ensure role
    await admin.from("user_roles").upsert({ user_id: userId, role: u.role }, { onConflict: "user_id,role" });

    results.push({ email: u.email, id: userId, ok: true });
  }

  return new Response(JSON.stringify({ password: SEED_PASSWORD, users: results }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
