import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Liquidaciones from "./pages/Liquidaciones.tsx";
import Costos from "./pages/Costos.tsx";
import Login from "./pages/Login.tsx";
import AdminUsers from "./pages/AdminUsers.tsx";
import Plantas from "./pages/Plantas.tsx";
import Notificaciones from "./pages/Notificaciones.tsx";
import AdminNotificaciones from "./pages/AdminNotificaciones.tsx";
import { Placeholder } from "./pages/Placeholder.tsx";
import Documentos from "./pages/Documentos.tsx";

const queryClient = new QueryClient();

const protect = (el: JSX.Element, admin = false) => (
  <ProtectedRoute requireAdmin={admin}>{el}</ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={protect(<Index />)} />
            <Route path="/liquidaciones" element={protect(<Liquidaciones />)} />
            <Route path="/costos" element={protect(<Costos />)} />
            <Route path="/admin/users" element={protect(<AdminUsers />, true)} />
            <Route path="/plantas" element={protect(<Plantas />)} />
            <Route path="/documentos" element={protect(<Documentos />)} />
            <Route path="/notificaciones" element={protect(<Notificaciones />)} />
            <Route path="/admin/notificaciones" element={protect(<AdminNotificaciones />, true)} />
            <Route path="/alertas" element={protect(<Placeholder title="Alertas" subtitle="Notificaciones del sistema" />)} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
