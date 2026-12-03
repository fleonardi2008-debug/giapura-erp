import { prisma } from "@/lib/db";
import { ZonaSurPedidoForm } from "@/components/zona-sur/pedido-form";
import { parsearDiasColegio } from "@/lib/zona-sur-colegio";
import { parsearTarifasAndreani } from "@/lib/zona-sur-andreani";
import { leerStockZonaSur } from "@/lib/zona-sur-stock";

export const dynamic = "force-dynamic";

export default async function ZonaSurPage() {
  const [{ stock, consumo }, config, skus] = await Promise.all([
    leerStockZonaSur(),
    prisma.zonaSurConfig.upsert({
      where: { id: "singleton" },
      create: { id: "singleton" },
      update: {},
    }),
    prisma.sku.findMany({
      where: {
        activo: true,
        nivel: { in: ["PACK", "FRASCO"] },
        // Zona Sur usa los mismos precios que IMPA (con su precio tachado).
        precioImpa: { not: null },
      },
      orderBy: { nombre: "asc" },
      select: { id: true, nombre: true, precioImpa: true, precioImpaTachado: true, imagenUrl: true, imagenPosX: true, imagenPosY: true, imagenZoom: true, nivel: true },
    }),
  ]);

  // Siempre se ofrecen los packs; los frascos sueltos solo si Fran lo prendió en la configuración.
  const habilitados = skus.filter((s) => s.nivel === "PACK" || config.frascosSueltos);
  const visibles = [...habilitados.filter((s) => s.nivel === "PACK"), ...habilitados.filter((s) => s.nivel !== "PACK")];

  return (
    <div className="gia-zona-sur">
      <ZonaSurPedidoForm
        config={{
          zonaNombre: config.zonaNombre,
          zonaCentroLat: config.zonaCentroLat,
          zonaCentroLng: config.zonaCentroLng,
          zonaRadioKm: config.zonaRadioKm,
          zonaPrecio: Number(config.zonaPrecio),
          cbuAlias: config.cbuAlias,
          titularCuenta: config.titularCuenta,
          colegioNombre: config.colegioNombre,
          ventanaTexto: config.ventanaTexto,
          whatsappContacto: config.whatsappContacto,
          retiroCasa: config.rutaInicio,
          colegioDias: parsearDiasColegio(config.colegioDias),
          descuentoEfectivo: config.descuentoEfectivo,
          andreaniActivo: config.andreaniActivo,
          andreaniTexto: config.andreaniTexto,
          andreaniTarifas: parsearTarifasAndreani(config.andreaniTarifas).tarifas,
        }}
        skus={visibles.map((s) => ({
          id: s.id,
          nombre: s.nombre,
          precioVenta: Number(s.precioImpa),
          precioTachado: s.precioImpaTachado ? Number(s.precioImpaTachado) : null,
          imagenUrl: s.imagenUrl,
          imagenPosicion: `${s.imagenPosX}% ${s.imagenPosY}%`,
          imagenZoom: s.imagenZoom / 100,
          esPack: s.nivel === "PACK",
          consumo: consumo[s.id] ?? {},
          ahorro: null,
        }))}
        stock={stock}
      />
    </div>
  );
}
