import { prisma } from "@/lib/db";

export type Fila = { nombre: string; visitas: number; carrito: number; compras: number; ventas: number };
export type Estadisticas = {
  visitas: number;
  vieronPack: number;
  carrito: number;
  pago: number;
  /** Todas las compras, se hayan podido unir a una visita o no */
  compras: number;
  ventas: number;
  comprasMedidas: number;
  fuentes: Fila[];
  anuncios: Fila[];
  equipos: Fila[];
};

/** Visitas y ventas de /envios desde una fecha. */
export async function estadisticasEnvios(desde: Date): Promise<Estadisticas> {
  const [grupos, pedidos] = await Promise.all([
    prisma.enviosVisita.groupBy({
      by: ["fuente", "campania", "anuncio", "celular"],
      where: { createdAt: { gte: desde } },
      _count: { _all: true, vioPackAt: true, carritoAt: true, pagoAt: true },
    }),
    prisma.zonaSurPedido.findMany({
      where: {
        canal: "ENVIOS",
        createdAt: { gte: desde },
        estado: { not: "CANCELADO" },
        OR: [{ pagadoAt: { not: null } }, { metodoPago: "TRANSFERENCIA" }],
      },
      select: { visitaId: true, total: true },
    }),
  ]);
  const ids = [...new Set(pedidos.flatMap((p) => (p.visitaId ? [p.visitaId] : [])))];
  const visitas = new Map(
    (await prisma.enviosVisita.findMany({ where: { id: { in: ids }, createdAt: { gte: desde } } })).map((v) => [v.id, v])
  );

  type Visita = { fuente: string; campania: string | null; anuncio: string | null; celular: boolean };
  const agrupar = (nombreDe: (v: Visita) => string | null): Fila[] => {
    const filas = new Map<string, Fila>();
    const fila = (v: Visita) => {
      const nombre = nombreDe(v);
      if (nombre === null) return null;
      const f = filas.get(nombre) ?? { nombre, visitas: 0, carrito: 0, compras: 0, ventas: 0 };
      filas.set(nombre, f);
      return f;
    };
    for (const g of grupos) {
      const f = fila(g);
      if (!f) continue;
      f.visitas += g._count._all;
      f.carrito += g._count.carritoAt;
    }
    for (const p of pedidos) {
      const v = p.visitaId ? visitas.get(p.visitaId) : undefined;
      const f = v && fila(v);
      if (!f) continue;
      f.compras += 1;
      f.ventas += Number(p.total);
    }
    return [...filas.values()].sort((a, b) => b.ventas - a.ventas || b.visitas - a.visitas).slice(0, 30);
  };

  const sumar = (campo: "_all" | "vioPackAt" | "carritoAt" | "pagoAt") => grupos.reduce((a, g) => a + g._count[campo], 0);
  return {
    visitas: sumar("_all"),
    vieronPack: sumar("vioPackAt"),
    carrito: sumar("carritoAt"),
    pago: sumar("pagoAt"),
    compras: pedidos.length,
    ventas: pedidos.reduce((a, p) => a + Number(p.total), 0),
    comprasMedidas: pedidos.filter((p) => p.visitaId && visitas.has(p.visitaId)).length,
    fuentes: agrupar((v) => v.fuente),
    anuncios: agrupar((v) => [v.campania, v.anuncio].filter(Boolean).join(" · ") || null),
    equipos: agrupar((v) => (v.celular ? "Celular" : "Computadora")),
  };
}
