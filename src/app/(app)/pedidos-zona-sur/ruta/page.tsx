import Link from "next/link";
import { prisma } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { PlanificadorRuta } from "@/components/zona-sur/planificador-ruta";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RutaPage() {
  const [config, pedidos] = await Promise.all([
    prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
    prisma.zonaSurPedido.findMany({
      where: { metodoEntrega: { in: ["ENVIO_ZONA", "FLEX"] }, NOT: { metodoPago: "TARJETA", pagadoAt: null }, estado: { in: ["PENDIENTE", "PREPARADO"] } },
      orderBy: { createdAt: "asc" },
      select: { id: true, clienteNombre: true, clienteTelefono: true, metodoPago: true, total: true, direccion: true, envioPiso: true, envioIndicaciones: true, envioLat: true, envioLng: true, estado: true },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Ruta de reparto</h1>
          <p className="text-muted-foreground">
            Entregas a domicilio sin entregar. Calcula el mejor orden según el tiempo de manejo real.
          </p>
        </div>
        <Link href="/pedidos-zona-sur" className={cn(buttonVariants({ variant: "secondary" }))}>
          Volver a pedidos
        </Link>
      </div>
      <PlanificadorRuta
        centro={{ lat: config.zonaCentroLat, lng: config.zonaCentroLng }}
        inicioInicial={config.rutaInicio}
        retiroInicial={config.rutaRetiro}
        finInicial={config.rutaFin}
        pedidos={pedidos.map((p) => ({
          id: p.id,
          nombre: p.clienteNombre,
          telefono: p.clienteTelefono,
          efectivo: p.metodoPago === "EFECTIVO",
          total: Number(p.total),
          direccion: p.direccion ?? "",
          piso: p.envioPiso,
          indicaciones: p.envioIndicaciones,
          lat: p.envioLat,
          lng: p.envioLng,
          estado: p.estado,
        }))}
      />
    </div>
  );
}
