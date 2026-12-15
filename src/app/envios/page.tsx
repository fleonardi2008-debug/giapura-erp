import { after } from "next/server";
import { prisma } from "@/lib/db";
import { preciosDeConfig, variantes } from "@/lib/ofertas";
import { mercadoPagoActivo } from "@/lib/mercadopago";
import { EnviosPedidoForm } from "@/components/zona-sur/envios-form";
import { ScriptOriginal, SeccionOriginal } from "@/components/zona-sur/seccion-original";
import { EncabezadoTienda } from "@/components/zona-sur/encabezado-tienda";
import { PieTienda } from "@/components/zona-sur/pie-tienda";
import { MedirVisita } from "@/components/zona-sur/medicion";
import { PopupDescuento } from "@/components/zona-sur/popup-descuento";
import { HTML_PORTADA, HTML_SECCIONES } from "./inicio-html";

export const dynamic = "force-dynamic";

/** Página de envíos: solo packs, por Flex (CABA y AMBA) o Andreani, con pago por transferencia. */
export default async function EnviosPage({ searchParams }: { searchParams: Promise<{ carrito?: string }> }) {
  // Vuelve desde el mail de recordatorio: se le rearma el carrito (solo los packs, ningún dato personal).
  const { carrito } = await searchParams;
  const guardado = carrito ? await prisma.carritoAbandonado.findUnique({ where: { id: String(carrito) }, select: { id: true, items: true, volvioAt: true, compradoAt: true } }) : null;
  if (guardado && !guardado.volvioAt && !guardado.compradoAt) {
    after(() => prisma.carritoAbandonado.update({ where: { id: guardado.id }, data: { volvioAt: new Date() } }));
  }
  const recuperado = guardado ? Object.fromEntries((guardado.items as { skuId: string; cantidad: number }[]).map((i) => [i.skuId, i.cantidad])) : undefined;
  const config = await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  const packs = variantes(preciosDeConfig(config));
  const popup = await prisma.codigoDescuento.findFirst({ where: { enPopup: true, activo: true } });

  return (
    <div className="gia-zona-sur">
      <MedirVisita pixelId={config.metaPixelId} />
      <EncabezadoTienda whatsapp={config.whatsappContacto} />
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
        packs={packs}
        recuperado={recuperado}
      />
      <SeccionOriginal html={HTML_SECCIONES} />
      <PieTienda whatsapp={config.whatsappContacto} />
      {popup && <PopupDescuento codigo={popup.codigo} porcentaje={popup.porcentaje} />}
      <ScriptOriginal />
    </div>
  );
}
