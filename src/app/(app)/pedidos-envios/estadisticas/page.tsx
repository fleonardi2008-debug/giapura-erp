import Link from "next/link";
import { EstadisticasEnvios } from "@/components/zona-sur/estadisticas-envios";
import { buttonVariants } from "@/components/ui/button";
import { VentasEnviosVista } from "@/components/zona-sur/ventas-envios";
import { estadisticasEnvios } from "@/lib/estadisticas-envios";
import { ventasEnvios } from "@/lib/ventas-envios";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const TODO = 1500;
const PERIODOS = [1, 7, 30, 90, 365, TODO];

function haceDias(dias: number) {
  return new Date(Date.now() - dias * 24 * 60 * 60 * 1000);
}

export default async function EstadisticasEnviosPage({ searchParams }: { searchParams: Promise<{ dias?: string }> }) {
  const pedido = Number((await searchParams).dias);
  const dias = PERIODOS.includes(pedido) ? pedido : 7;
  const [e, v] = await Promise.all([estadisticasEnvios(haceDias(dias)), ventasEnvios(haceDias(dias), dias)]);
  return (
    <div className="max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Estadísticas de /envios</h1>
          <p className="text-muted-foreground">Ventas, clientes, productos, zonas, descuentos, visitas y de dónde vienen.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/pedidos-envios/estadisticas/importar" className={cn(buttonVariants({ variant: "outline" }))}>
            Ventas anteriores
          </Link>
          <Link href="/pedidos-envios" className={cn(buttonVariants({ variant: "secondary" }))}>
            Volver
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {PERIODOS.map((d) => (
          <Link
            key={d}
            href={`/pedidos-envios/estadisticas?dias=${d}`}
            aria-current={d === dias ? "page" : undefined}
            className={cn(buttonVariants({ variant: d === dias ? "default" : "outline", size: "sm" }))}
          >
            {d === 1 ? "Últimas 24 horas" : d === TODO ? "Todo" : `${d} días`}
          </Link>
        ))}
      </div>
      <VentasEnviosVista v={v} />
      <h2 className="pt-2 text-xl font-semibold">Visitas y de dónde vienen</h2>
      <EstadisticasEnvios e={e} />
    </div>
  );
}
