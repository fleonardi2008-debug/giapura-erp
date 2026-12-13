import Link from "next/link";
import { prisma } from "@/lib/db";
import { buttonVariants } from "@/components/ui/button";
import { EnviosConfigForm } from "@/components/zona-sur/envios-config-form";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EnviosConfigPage() {
  const [config, packs] = await Promise.all([
    prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
    prisma.sku.findMany({
      where: { activo: true, nivel: "PACK" },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, precioEnvios: true, precioEnviosTachado: true },
    }),
  ]);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Precios y envíos</h1>
          <p className="text-muted-foreground">
            Lo que se ve en{" "}
            <a href="/envios" target="_blank" rel="noopener noreferrer" className="underline">
              /envios
            </a>
            . El alias y tu WhatsApp son los mismos de Zona Sur.
          </p>
        </div>
        <Link href="/pedidos-envios" className={cn(buttonVariants({ variant: "secondary" }))}>
          Volver
        </Link>
      </div>
      <EnviosConfigForm
        config={{
          flexPrecio: String(Number(config.enviosFlexPrecio)),
          domicilioPrecio: String(Number(config.enviosDomicilioPrecio)),
          domicilioTachado: String(Number(config.enviosDomicilioTachado)),
          flexTachado: String(Number(config.enviosFlexTachado)),
          sucursalTachado: String(Number(config.enviosSucursalTachado)),
          sucursalPrecio: String(Number(config.enviosSucursalPrecio)),
          flexPlazo: config.enviosFlexPlazo,
          andreaniPlazo: config.enviosAndreaniPlazo,
          cpAmba: config.enviosCpAmba,
        }}
        packs={packs.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          precio: p.precioEnvios ? String(Number(p.precioEnvios)) : "",
          tachado: p.precioEnviosTachado ? String(Number(p.precioEnviosTachado)) : "",
        }))}
      />
    </div>
  );
}
