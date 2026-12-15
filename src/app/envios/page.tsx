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
import { BarraComprar } from "@/components/zona-sur/barra-comprar";
import { SeccionRecetas } from "@/components/zona-sur/seccion-recetas";
import { RECETAS } from "@/lib/recetas";
import { HTML_PORTADA, HTML_SECCIONES } from "./inicio-html";

// Copia solo de las fotos del carrusel de opiniones (sin el título), para ponerla debajo de los packs.
// La sección de opiniones con su título queda donde estaba.
const CARRUSEL = HTML_SECCIONES.match(/<div class="gia-carrusel gia-reveal"[\s\S]*?<\/button>\s*<\/div>/)?.[0] ?? "";
const FOTOS_OPINIONES = CARRUSEL ? `<section class="gia-testi gia-testi--fotos"><div class="gia-patron" data-gia-patron style="--gia-op:.17"><div style="background-image:url('/inicio/v2/patron-mani-marron.webp');background-size:460px auto"></div></div><div class="gia-wrap gia-wrap--xl">${CARRUSEL}</div></section>` : "";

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
  // El precio mas bajo se lee de la configuracion, asi la portada nunca queda con un numero viejo.
  const desde = Math.min(...packs.map((p) => p.precio));
  const desdeTexto = `$${desde.toLocaleString("es-AR")}`;
  const popup = await prisma.codigoDescuento.findFirst({ where: { enPopup: true, activo: true } });

  return (
    <div className="gia-zona-sur">
      <MedirVisita pixelId={config.metaPixelId} />
      <EncabezadoTienda whatsapp={config.whatsappContacto} conRecetas={RECETAS.length > 0} />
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
      {FOTOS_OPINIONES && <SeccionOriginal html={FOTOS_OPINIONES} />}
      <SeccionRecetas recetas={RECETAS} />
      <SeccionOriginal html={HTML_SECCIONES} />
      <PieTienda whatsapp={config.whatsappContacto} />
      <BarraComprar desde={desdeTexto} />
      {popup && <PopupDescuento codigo={popup.codigo} porcentaje={popup.porcentaje} unico={popup.unUsoPorPersona} />}
      <ScriptOriginal />
    </div>
  );
}
