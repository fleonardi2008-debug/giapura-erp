import Link from "next/link";
import { prisma } from "@/lib/db";
import { FRASCOS, preciosDeConfig } from "@/lib/ofertas";
import { buttonVariants } from "@/components/ui/button";
import { CarritoConfig } from "@/components/zona-sur/carrito-config";
import { mailActivo } from "@/lib/mail";
import { CodigosDescuento } from "@/components/zona-sur/codigos-descuento";
import { EnviosConfigForm } from "@/components/zona-sur/envios-config-form";
import { PixelConfig } from "@/components/zona-sur/pixel-config";
import { avisoMetaActivo } from "@/lib/meta";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EnviosConfigPage() {
  const config = await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  const precios = preciosDeConfig(config);
  const [codigos, usos] = await Promise.all([
    prisma.codigoDescuento.findMany({ orderBy: { createdAt: "asc" } }),
    prisma.zonaSurPedido.groupBy({ by: ["codigoDescuento"], where: { codigoDescuento: { not: null } }, _count: { _all: true } }),
  ]);

  const hace30 = new Date();
  hace30.setDate(hace30.getDate() - 30);
  const carritos = await prisma.carritoAbandonado.findMany({
    where: { updatedAt: { gt: hace30 } },
    select: { programadoAt: true, volvioAt: true, compradoAt: true, bajaAt: true },
  });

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
        ofertas={FRASCOS.map((frascos) => ({
          frascos,
          precio: String(precios[frascos].precio),
          tachado: String(precios[frascos].tachado ?? 0),
        }))}
      />
      <PixelConfig pixelId={config.metaPixelId} avisoActivo={avisoMetaActivo()} />
      <CarritoConfig
        activo={config.carritoActivo}
        mailsPedido={config.mailsPedidoActivo}
        responderA={config.carritoResponderA}
        claveCargada={mailActivo()}
        numeros={{
          dejaronMail: carritos.length,
          conRecordatorio: carritos.filter((c) => c.programadoAt).length,
          volvieron: carritos.filter((c) => c.volvioAt).length,
          recuperados: carritos.filter((c) => c.volvioAt && c.compradoAt).length,
          bajas: carritos.filter((c) => c.bajaAt).length,
        }}
      />
      <CodigosDescuento
        codigos={codigos.map((c) => ({
          id: c.id,
          codigo: c.codigo,
          porcentaje: c.porcentaje,
          activo: c.activo,
          enPopup: c.enPopup,
          unUsoPorPersona: c.unUsoPorPersona,
          pedidos: usos.find((u) => u.codigoDescuento === c.codigo)?._count._all ?? 0,
        }))}
      />
    </div>
  );
}
