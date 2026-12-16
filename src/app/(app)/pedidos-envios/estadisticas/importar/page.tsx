import Link from "next/link";
import { ImportarVentas } from "@/components/zona-sur/importar-ventas";
import { buttonVariants } from "@/components/ui/button";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ImportarVentasPage() {
  const cargadas = await prisma.ventaHistorica.count();
  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ventas anteriores</h1>
          <p className="text-muted-foreground">Solo para las estadísticas: no descuentan stock ni mandan mails. Cargadas hasta ahora: {cargadas}.</p>
        </div>
        <Link href="/pedidos-envios/estadisticas" className={cn(buttonVariants({ variant: "secondary" }))}>
          Volver
        </Link>
      </div>
      <ImportarVentas />
    </div>
  );
}
