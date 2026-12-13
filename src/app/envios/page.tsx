import { prisma } from "@/lib/db";
import { mercadoPagoActivo } from "@/lib/mercadopago";
import { EnviosPedidoForm } from "@/components/zona-sur/envios-form";
import { ScriptOriginal, SeccionOriginal } from "@/components/zona-sur/seccion-original";
import { HTML_PORTADA, HTML_SECCIONES } from "./inicio-html";

export const dynamic = "force-dynamic";

/** Página de envíos: solo packs, por Flex (CABA y AMBA) o Andreani, con pago por transferencia. */
export default async function EnviosPage() {
  const [config, packs] = await Promise.all([
    prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
    prisma.sku.findMany({
      where: { activo: true, nivel: "PACK", precioEnvios: { not: null } },
      orderBy: { precioEnvios: "asc" },
      select: {
        id: true,
        nombre: true,
        precioEnvios: true,
        precioEnviosTachado: true,
        imagenUrl: true,
        imagenPosX: true,
        imagenPosY: true,
        imagenZoom: true,
      },
    }),
  ]);

  return (
    <div className="gia-zona-sur">
      <p className="bg-[#240d08] px-4 py-2 text-center text-xs font-bold text-[#f5eedf] sm:text-sm">
        🥜 Sin azúcar añadida · Sin aceites añadidos · Producción fresca · Envíos a toda Argentina 📦
      </p>
      <SeccionOriginal html={HTML_PORTADA} />
      <EnviosPedidoForm
        config={{
          flexPrecio: Number(config.enviosFlexPrecio),
          domicilioPrecio: Number(config.enviosDomicilioPrecio),
          domicilioTachado: Number(config.enviosDomicilioTachado),
          flexTachado: Number(config.enviosFlexTachado),
          sucursalTachado: Number(config.enviosSucursalTachado),
          sucursalPrecio: Number(config.enviosSucursalPrecio),
          flexPlazo: config.enviosFlexPlazo,
          andreaniPlazo: config.enviosAndreaniPlazo,
          cpAmba: config.enviosCpAmba,
          cbuAlias: config.cbuAlias,
          titularCuenta: config.titularCuenta,
          whatsappContacto: config.whatsappContacto,
          tarjetaActiva: mercadoPagoActivo(),
        }}
        packs={packs.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          precio: Number(p.precioEnvios),
          tachado: p.precioEnviosTachado ? Number(p.precioEnviosTachado) : null,
          imagenUrl: p.imagenUrl,
          imagenPosicion: `${p.imagenPosX}% ${p.imagenPosY}%`,
          imagenZoom: p.imagenZoom / 100,
        }))}
      />
      <SeccionOriginal html={HTML_SECCIONES} />
      <ScriptOriginal />
    </div>
  );
}
