import { AppLayout } from "@/components/AppLayout";
import { Construction } from "lucide-react";

export const Placeholder = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <AppLayout title={title} subtitle={subtitle}>
    <div className="bg-card border border-border rounded-xl p-16 text-center shadow-sm">
      <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-soft text-primary mb-4">
        <Construction className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold">Próximamente</h2>
      <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
        Este módulo estará disponible en una próxima iteración. La estructura está lista para crecer.
      </p>
    </div>
  </AppLayout>
);
