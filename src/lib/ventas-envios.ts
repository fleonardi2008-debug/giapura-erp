/** Métricas de ventas de /envios que salen de los pedidos (no dependen de la medición de visitas). Solo servidor. */
import { prisma } from "@/lib/db";

const ZONA = "America/Argentina/Buenos_Aires";

export type Resumen = { visitas: number; compras: number; ventas: number; ticket: number };
export type Barra = { etiqueta: string; ventas: number; compras: number };
export type Linea = { nombre: string; cantidad: number; ventas: number; extra?: number };
export type VentasEnvios = {
  actual: Resumen;
  anterior: Resumen;
  serie: Barra[];
  porHora: boolean;
  porMes: boolean;
  nuevos: { clientes: number; compras: number; ventas: number };
  recurrentes: { clientes: number; compras: number; ventas: number };
  packs: Linea[];
  provincias: Linea[];
  ciudades: Linea[];
  codigos: Linea[];
  sinCodigo: { compras: number; ventas: number };
  descuentos: number;
  entregas: Linea[];
  pagos: Linea[];
  tiempo: { visitasMedidas: number; segundosPromedio: number; scrollPromedio: number; llegaronAl75: number };
};

const normalizar = (t: string | null | undefined) =>
  (t ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\./g, "")
    .trim()
    .toLowerCase();

const bonito = (t: string) => t.trim().toLowerCase().replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase());

/** Mismo criterio que en Estadísticas: pedidos de /envios pagados (o por transferencia) y no cancelados. */
const VENDIDO = {
  canal: "ENVIOS",
  estado: { not: "CANCELADO" as const },
  OR: [{ pagadoAt: { not: null } }, { metodoPago: "TRANSFERENCIA" as const }],
};

function acumular(mapa: Map<string, Linea>, nombre: string, cantidad: number, ventas: number) {
  const l = mapa.get(nombre) ?? { nombre, cantidad: 0, ventas: 0 };
  l.cantidad += cantidad;
  l.ventas += ventas;
  mapa.set(nombre, l);
}
const ordenado = (m: Map<string, Linea>, tope = 12) => [...m.values()].sort((a, b) => b.ventas - a.ventas || b.cantidad - a.cantidad).slice(0, tope);

/** Ventas de antes de la tienda propia (tabla VentaHistorica), con la forma que usan estas métricas. */
async function anteriores(desde: Date, hasta: Date) {
  const filas = await prisma.ventaHistorica.findMany({ where: { fecha: { gte: desde, lt: hasta } } });
  return filas.map((f) => ({ ...f, total: Number(f.total), items: f.items as { nombre: string; cantidad: number; subtotal: number }[] }));
}

async function resumen(desde: Date, hasta: Date): Promise<Resumen> {
  const [visitas, nuevos, viejos] = await Promise.all([
    prisma.enviosVisita.count({ where: { createdAt: { gte: desde, lt: hasta } } }),
    prisma.zonaSurPedido.findMany({ where: { ...VENDIDO, createdAt: { gte: desde, lt: hasta } }, select: { total: true } }),
    anteriores(desde, hasta),
  ]);
  const pedidos = [...nuevos, ...viejos];
  const ventas = pedidos.reduce((a, p) => a + Number(p.total), 0);
  return { visitas, compras: pedidos.length, ventas, ticket: pedidos.length ? ventas / pedidos.length : 0 };
}

export async function ventasEnvios(desde: Date, dias: number): Promise<VentasEnvios> {
  const hasta = new Date();
  const largo = hasta.getTime() - desde.getTime();
  const antes = new Date(desde.getTime() - largo);

  const [anterior, propios, viejos, tiempos] = await Promise.all([
    resumen(antes, desde),
    prisma.zonaSurPedido.findMany({
      where: { ...VENDIDO, createdAt: { gte: desde } },
      select: {
        createdAt: true,
        total: true,
        descuento: true,
        codigoDescuento: true,
        clienteEmail: true,
        metodoEntrega: true,
        andreaniModalidad: true,
        metodoPago: true,
        envioProvincia: true,
        envioCiudad: true,
        envioCp: true,
        items: { select: { nombre: true, cantidad: true, subtotal: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    anteriores(desde, hasta),
    prisma.enviosVisita.aggregate({
      where: { createdAt: { gte: desde }, segundos: { not: null } },
      _count: { _all: true },
      _avg: { segundos: true, scrollMax: true },
    }),
  ]);
  const pedidos = [
    ...propios.map((p) => ({ ...p, historica: false, entregaVieja: "" })),
    ...viejos.map((v) => ({
      historica: true,
      entregaVieja: v.entrega,
      createdAt: v.fecha,
      total: v.total,
      descuento: 0,
      codigoDescuento: null,
      clienteEmail: v.email || v.cliente,
      metodoEntrega: null,
      andreaniModalidad: null,
      metodoPago: null,
      envioProvincia: v.provincia,
      envioCiudad: v.ciudad,
      envioCp: v.cp,
      items: v.items,
    })),
  ].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const visitasActual = await prisma.enviosVisita.count({ where: { createdAt: { gte: desde } } });
  const llegaronAl75 = await prisma.enviosVisita.count({ where: { createdAt: { gte: desde }, scrollMax: { gte: 75 } } });

  const ventas = pedidos.reduce((a, p) => a + Number(p.total), 0);
  const actual: Resumen = { visitas: visitasActual, compras: pedidos.length, ventas, ticket: pedidos.length ? ventas / pedidos.length : 0 };

  // Ventas por día (por hora si se mira solo el último día).
  const porHora = dias <= 1;
  const porMes = dias > 90;
  const fmt = (d: Date) =>
    porHora
      ? `${d.toLocaleTimeString("en-GB", { timeZone: ZONA, hour: "2-digit" }).slice(0, 2)} h`
      : d.toLocaleDateString("en-CA", { timeZone: ZONA }).slice(0, porMes ? 7 : 10);
  const serie = new Map<string, Barra>();
  // Por mes, las barras arrancan en la primera venta del período.
  const pasos = porHora ? 24 : porMes ? Math.ceil((hasta.getTime() - (pedidos[0]?.createdAt.getTime() ?? hasta.getTime())) / 86400_000) + 1 : dias;
  for (let i = pasos - 1; i >= 0; i--) {
    const d = new Date(hasta.getTime() - i * (porHora ? 3600_000 : 86400_000));
    const clave = fmt(d);
    if (!serie.has(clave)) serie.set(clave, { etiqueta: porHora ? clave : porMes ? clave.slice(5, 7) + "/" + clave.slice(2, 4) : clave.slice(8) + "/" + clave.slice(5, 7), ventas: 0, compras: 0 });
  }
  for (const p of pedidos) {
    const b = serie.get(fmt(p.createdAt));
    if (b) {
      b.ventas += Number(p.total);
      b.compras += 1;
    }
  }

  // Nuevos y recurrentes: es recurrente quien ya había comprado antes (en cualquier fecha) con el mismo mail.
  const mails = [...new Set(pedidos.map((p) => p.clienteEmail.trim().toLowerCase()))];
  const [antesPropios, antesViejos] = await Promise.all([
    prisma.zonaSurPedido.findMany({
      where: { ...VENDIDO, clienteEmail: { in: mails, mode: "insensitive" } },
      select: { clienteEmail: true, createdAt: true },
    }),
    prisma.ventaHistorica.findMany({ where: { OR: [{ email: { in: mails } }, { cliente: { in: viejos.map((v) => v.cliente) } }] }, select: { email: true, cliente: true, fecha: true } }),
  ]);
  const historial = [...antesPropios, ...antesViejos.map((v) => ({ clienteEmail: v.email || v.cliente, createdAt: v.fecha }))];
  const primera = new Map<string, number>();
  for (const h of historial) {
    const k = h.clienteEmail.trim().toLowerCase();
    primera.set(k, Math.min(primera.get(k) ?? Infinity, h.createdAt.getTime()));
  }
  const nuevos = { clientes: new Set<string>(), compras: 0, ventas: 0 };
  const recurrentes = { clientes: new Set<string>(), compras: 0, ventas: 0 };
  const packs = new Map<string, Linea>();
  const provincias = new Map<string, Linea>();
  const ciudades = new Map<string, Linea>();
  const codigos = new Map<string, Linea>();
  const entregas = new Map<string, Linea>();
  const pagos = new Map<string, Linea>();
  let descuentos = 0;
  const sinCodigo = { compras: 0, ventas: 0 };

  for (const p of pedidos) {
    const k = p.clienteEmail.trim().toLowerCase();
    const total = Number(p.total);
    const grupo = (primera.get(k) ?? 0) < p.createdAt.getTime() ? recurrentes : nuevos;
    grupo.clientes.add(k);
    grupo.compras += 1;
    grupo.ventas += total;

    for (const i of p.items) acumular(packs, i.nombre.replace(/\s*\(.*$/, "").trim() || i.nombre, i.cantidad, Number(i.subtotal));

    const prov = normalizar(p.envioProvincia) || (Number(p.envioCp) >= 1000 && Number(p.envioCp) < 1500 ? "caba" : "");
    acumular(provincias, prov ? (prov === "caba" ? "CABA" : bonito(p.envioProvincia?.replace(/\./g, "") ?? prov)) : "Sin dato", 1, total);
    const ciudad = normalizar(p.envioCiudad);
    if (ciudad) acumular(ciudades, bonito(p.envioCiudad ?? ciudad), 1, total);

    // De las ventas anteriores no se conoce el código ni el medio de pago.
    if (p.historica) {
      if (p.entregaVieja) acumular(entregas, p.entregaVieja, 1, total);
      continue;
    }

    if (p.codigoDescuento) {
      acumular(codigos, p.codigoDescuento.toUpperCase(), 1, total);
      const l = codigos.get(p.codigoDescuento.toUpperCase())!;
      l.extra = (l.extra ?? 0) + Number(p.descuento);
      descuentos += Number(p.descuento);
    } else {
      sinCodigo.compras += 1;
      sinCodigo.ventas += total;
    }
    acumular(entregas, p.metodoEntrega === "FLEX" ? "Flex a domicilio" : p.andreaniModalidad === "SUCURSAL" ? "Andreani a sucursal" : "Andreani a domicilio", 1, total);
    acumular(pagos, p.metodoPago === "TARJETA" ? "Mercado Pago" : "Transferencia", 1, total);
  }

  return {
    actual,
    anterior,
    serie: [...serie.values()],
    porHora,
    porMes,
    nuevos: { clientes: nuevos.clientes.size, compras: nuevos.compras, ventas: nuevos.ventas },
    recurrentes: { clientes: recurrentes.clientes.size, compras: recurrentes.compras, ventas: recurrentes.ventas },
    packs: ordenado(packs),
    provincias: ordenado(provincias),
    ciudades: ordenado(ciudades),
    codigos: ordenado(codigos),
    sinCodigo,
    descuentos,
    entregas: ordenado(entregas),
    pagos: ordenado(pagos),
    tiempo: {
      visitasMedidas: tiempos._count._all,
      segundosPromedio: tiempos._avg.segundos ?? 0,
      scrollPromedio: tiempos._avg.scrollMax ?? 0,
      llegaronAl75,
    },
  };
}
