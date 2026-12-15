/** Mails a quien compró: "pedido confirmado" (cuando se acredita el pago) y "pedido enviado" (cuando pasa a Preparado). Solo servidor. */
import { prisma } from "@/lib/db";
import { enviarMail, mailActivo } from "@/lib/mail";

const TIENDA = "https://www.giapura.com.ar";
const moneda = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

function escapar(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export type DatosPedidoMail = {
  numero: string;
  nombre: string;
  items: { nombre: string; cantidad: number; subtotal: number }[];
  descuento: number;
  codigo: string | null;
  envio: number;
  total: number;
  direccion: string;
  formaEnvio: string;
  plazo: string;
  sucursal: string | null;
  transferencia: boolean;
};

/** El mismo número que se ve en RedChat. */
export const numeroDePedido = (id: string) => `#GIA-${id.slice(-6).toUpperCase()}`;

function armar(asunto: string, vista: string, intro: string[], d: DatosPedidoMail, cierre: string[], conResumen: boolean) {
  const lineasResumen = [
    ...d.items.map((i) => `${i.cantidad} × ${i.nombre}: ${moneda(i.subtotal)}`),
    ...(d.descuento > 0 ? [`Descuento${d.codigo ? ` (${d.codigo})` : ""}: −${moneda(d.descuento)}`] : []),
    `Envío: ${d.envio > 0 ? moneda(d.envio) : "gratis"}`,
    `Total: ${moneda(d.total)}`,
  ];
  const lineasEnvio = [
    `Forma de envío: ${d.formaEnvio}`,
    d.sucursal ? `Retirás en: ${d.sucursal}` : `Dirección: ${d.direccion}`,
    `Llega en: ${d.plazo}`,
  ];
  const parrafo = (t: string) => `<p style="margin:0 0 16px">${escapar(t)}</p>`;
  const lista = (titulo: string, lineas: string[]) =>
    `<p style="margin:0 0 6px"><strong>${escapar(titulo)}</strong></p><p style="margin:0 0 16px">${lineas.map(escapar).join("<br>")}</p>`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222222">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapar(vista)}</div>
${intro.map(parrafo).join("\n")}
${conResumen ? lista(`Tu pedido ${d.numero}`, lineasResumen) : ""}
${lista("Cómo te llega", lineasEnvio)}
${cierre.map(parrafo).join("\n")}
<p style="margin:8px 0 0"><img src="${TIENDA}/inicio/v2/logo-mail.png" width="110" alt="Giapura" style="display:block;border:0;margin:0 0 4px"></p>
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#777777">Te escribimos por tu compra en giapura.com.ar.</p>
</body></html>`;
  const texto = [
    ...intro,
    ...(conResumen ? [`Tu pedido ${d.numero}`, ...lineasResumen] : []),
    "Cómo te llega",
    ...lineasEnvio,
    ...cierre,
  ].join("\n\n");
  return { asunto, html, texto };
}

export function armarMailConfirmado(d: DatosPedidoMail) {
  const hola = `Hola, ${d.nombre}.`;
  return armar(
    `tu pedido ${d.numero} está confirmado`,
    d.transferencia ? "Recibimos tu comprobante." : "Recibimos tu pago.",
    [
      hola,
      d.transferencia
        ? "Recibimos tu pedido y tu comprobante de transferencia. Lo revisamos y te avisamos apenas lo confirmemos."
        : "Recibimos tu pedido y el pago ya está acreditado. Gracias por elegir Giapura.",
    ],
    d,
    [
      "Cuando lo despachemos, te mando otro mail.",
      "Si algo no está bien (la dirección, el teléfono, los sabores), respondé este mail y lo arreglamos antes de que salga. Lo leo yo.",
      "Fran",
    ],
    true
  );
}

export function armarMailEnviado(d: DatosPedidoMail) {
  return armar(
    `tu pedido ${d.numero} ya salió`,
    "Ya está preparado y en camino.",
    [`Hola, ${d.nombre}.`, `Tu pedido ${d.numero} ya está preparado y va en camino.`],
    d,
    [
      "Si necesitás cambiar algo o tenés alguna duda con la entrega, respondé este mail.",
      "Y cuando lo pruebes, contame qué te pareció: respondé este mail, lo leo yo.",
      "Fran",
    ],
    false
  );
}

export function datosDeEjemplo(): DatosPedidoMail {
  return {
    numero: "#GIA-4F2A9C",
    nombre: "Ana",
    items: [{ nombre: "Llevate 4 (2 maní + 2 con cacao)", cantidad: 1, subtotal: 33990 }],
    descuento: 0,
    codigo: null,
    envio: 6000,
    total: 39990,
    direccion: "Siempre Viva 742, Palermo, CABA",
    formaEnvio: "Flex a domicilio",
    plazo: "24 a 48 hs",
    sucursal: null,
    transferencia: false,
  };
}

type PedidoConItems = NonNullable<Awaited<ReturnType<typeof cargar>>>;

async function cargar(id: string) {
  return prisma.zonaSurPedido.findUnique({ where: { id }, include: { items: true } });
}

function datosDe(p: PedidoConItems, config: { enviosFlexPlazo: string; enviosAndreaniPlazo: string }): DatosPedidoMail {
  const flex = p.metodoEntrega === "FLEX";
  const sucursal = !flex && p.andreaniModalidad === "SUCURSAL";
  return {
    numero: numeroDePedido(p.id),
    nombre: p.clienteNombre.trim().split(/\s+/)[0] || "ahí",
    items: p.items.map((i) => ({ nombre: i.nombre, cantidad: i.cantidad, subtotal: Number(i.subtotal) })),
    descuento: Number(p.descuento),
    codigo: p.codigoDescuento,
    envio: Number(p.costoEnvio),
    total: Number(p.total),
    direccion: [p.envioCalle, p.envioNumero].filter(Boolean).join(" ") + (p.envioCiudad ? `, ${p.envioCiudad}` : ""),
    formaEnvio: flex ? "Flex a domicilio" : sucursal ? "Andreani, retiro en sucursal" : "Andreani a domicilio",
    plazo: flex ? config.enviosFlexPlazo : config.enviosAndreaniPlazo,
    sucursal: sucursal ? (p.puntoElegido?.replace("Sucursal Andreani: ", "") ?? "la sucursal que elegiste") : null,
    transferencia: p.metodoPago !== "TARJETA",
  };
}

async function configDeMails() {
  if (!mailActivo()) return null;
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" } });
  return config?.mailsPedidoActivo ? config : null;
}

/** Pagado (o transferencia): recién ahí el pedido cuenta como confirmado. */
const CONFIRMABLE = { OR: [{ metodoPago: { not: "TARJETA" as const } }, { pagadoAt: { not: null } }] };

/** Manda el mail de "pedido confirmado", una sola vez por pedido. Nunca rompe lo que lo llama. */
export async function mailPedidoConfirmado(pedidoId: string) {
  try {
    const config = await configDeMails();
    if (!config) return;
    const tomado = await prisma.zonaSurPedido.updateMany({
      where: { id: pedidoId, canal: "ENVIOS", mailConfirmadoAt: null, ...CONFIRMABLE },
      data: { mailConfirmadoAt: new Date() },
    });
    if (tomado.count === 0) return;
    const p = await cargar(pedidoId);
    if (!p) return;
    try {
      const mail = armarMailConfirmado(datosDe(p, config));
      await enviarMail({ para: p.clienteEmail, ...mail, responderA: config.carritoResponderA, clave: `pedido-confirmado-${p.id}` });
    } catch (error) {
      console.error("No se pudo mandar el mail de pedido confirmado", error);
      // Se libera para que el próximo aviso de pago lo reintente.
      await prisma.zonaSurPedido.update({ where: { id: p.id }, data: { mailConfirmadoAt: null } });
    }
  } catch (error) {
    console.error("Falló el mail de pedido confirmado", error);
  }
}

/** Manda el mail de "pedido enviado" a los pedidos que quedaron en Preparado, una sola vez por pedido. */
export async function mailPedidosEnviados(ids: string[]) {
  try {
    const config = await configDeMails();
    if (!config) return;
    for (const id of ids) {
      const tomado = await prisma.zonaSurPedido.updateMany({
        where: { id, canal: "ENVIOS", estado: "PREPARADO", mailEnviadoAt: null, ...CONFIRMABLE },
        data: { mailEnviadoAt: new Date() },
      });
      if (tomado.count === 0) continue;
      const p = await cargar(id);
      if (!p) continue;
      try {
        const mail = armarMailEnviado(datosDe(p, config));
        await enviarMail({ para: p.clienteEmail, ...mail, responderA: config.carritoResponderA, clave: `pedido-enviado-${p.id}` });
      } catch (error) {
        console.error("No se pudo mandar el mail de pedido enviado", error);
        await prisma.zonaSurPedido.update({ where: { id: p.id }, data: { mailEnviadoAt: null } });
      }
    }
  } catch (error) {
    console.error("Falló el mail de pedido enviado", error);
  }
}
