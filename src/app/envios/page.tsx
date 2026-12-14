import { prisma } from "@/lib/db";
import { preciosDeConfig, variantes } from "@/lib/ofertas";
import { mercadoPagoActivo } from "@/lib/mercadopago";
import { EnviosPedidoForm } from "@/components/zona-sur/envios-form";
import { ScriptOriginal, SeccionOriginal } from "@/components/zona-sur/seccion-original";
import { HTML_PORTADA, HTML_SECCIONES } from "./inicio-html";

export const dynamic = "force-dynamic";

/** Página de envíos: solo packs, por Flex (CABA y AMBA) o Andreani, con pago por transferencia. */
export default async function EnviosPage() {
  const config = await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  const packs = variantes(preciosDeConfig(config));

  return (
    <div className="gia-zona-sur">
      <p className="bg-[#240d08] px-4 py-2 text-center text-xs font-bold text-[#f5eedf] sm:text-sm">
        🥜 Sin azúcar añadida · Sin aceites añadidos · Producción fresca · Envío gratis desde $60.000 📦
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
        packs={packs}
      />
      <SeccionOriginal html={HTML_SECCIONES} />
      <ScriptOriginal />
    </div>
  );
}
