import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

export const AppLayout = ({ children, title, subtitle, actions }: {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) => {
  const { profile, role, signOut } = useAuth();
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="ml-[220px]">
        <header className="no-print sticky top-0 z-30 bg-background/80 backdrop-blur border-b border-border">
          <div className="px-8 py-5 flex items-end justify-between gap-6">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
              {subtitle && <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-4">
              {actions && <div className="flex items-center gap-2">{actions}</div>}
              {profile && (
                <div className="flex items-center gap-3 pl-4 border-l border-border">
                  <div className="text-right leading-tight">
                    <div className="text-sm font-medium text-foreground">{profile.full_name ?? profile.email}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {profile.organization_name ?? (role === "admin" ? "Administrador" : "—")}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={signOut} title="Cerrar sesión">
                    <LogOut className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="px-8 py-6">{children}</main>
      </div>
    </div>
  );
};
