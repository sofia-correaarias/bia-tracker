import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Factory, FileText,
  Folder, Bell, Wallet, Shield, Send,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useNotifications } from "@/hooks/useNotifications";

const baseItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/plantas", label: "Plantas", icon: Factory },
  { to: "/liquidaciones", label: "Liquidaciones", icon: FileText },
  { to: "/costos", label: "Costos", icon: Wallet },
  { to: "/documentos", label: "Documentos", icon: Folder },
  { to: "/notificaciones", label: "Notificaciones", icon: Bell, badge: true },
];

export const Sidebar = () => {
  const { role } = useAuth();
  const { unreadCount } = useNotifications();
  const items = role === "admin"
    ? [...baseItems,
       { to: "/admin/users", label: "Usuarios", icon: Shield },
       { to: "/admin/notificaciones", label: "Enviar notif.", icon: Send }]
    : baseItems;

  return (
    <aside className="no-print fixed inset-y-0 left-0 w-[220px] bg-sidebar text-sidebar-foreground flex flex-col z-40">
      <div className="px-6 py-6 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center font-bold text-primary-foreground text-sm">
            B
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-white">BIAG</div>
            <div className="text-[10px] uppercase tracking-wider text-sidebar-foreground/60">Energy Settlements</div>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {items.map((it: any) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-white"
              }`
            }
          >
            <it.icon className="h-4 w-4" />
            <span className="flex-1">{it.label}</span>
            {it.badge && unreadCount > 0 && (
              <span className="bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[20px] text-center">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="px-4 py-4 border-t border-sidebar-border text-[11px] text-sidebar-foreground/50">
        v1.0 · BIAG © 2026
      </div>
    </aside>
  );
};
