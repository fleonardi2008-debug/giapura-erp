/** Recordatorios por mail de los carritos sin terminar. Solo servidor. */
import { prisma } from "@/lib/db";
import { cancelarMail, enviarMail } from "@/lib/mail";
import { porcentajeOff } from "@/lib/impa";
import { preciosDeConfig, variantes, type Variante } from "@/lib/ofertas";

export const TIENDA = "https://www.giapura.com.ar";
const HORA = 60 * 60 * 1000;
const moneyAR = (n: number) => n.toLocaleString("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 });

export type ItemCarrito = { skuId: string; cantidad: number };
/** Cuándo sale cada recordatorio, contado desde que dejó el mail. */
export const ESPERAS_HORAS = [1, 24];

const TEXTOS = [
  {
    asunto: "Te quedó el pedido a medio hacer",
    titulo: "Tus frascos te están esperando",
    parrafo: "Soy Fran. Vi que armaste tu pedido y no llegaste a terminarlo. Te lo guardé para que no tengas que armarlo de nuevo.",
  },
  {
    asunto: "¿Te ayudo con tu pedido?",
    titulo: "¿Te quedó alguna duda?",
    parrafo: "Soy Fran. Tu pedido sigue guardado. Si algo te frenó (el envío, el pago, los sabores), respondeme este mail y lo vemos.",
  },
];

function escapar(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** El mail número `n` (0 o 1) con los packs elegidos. */
export function armarMail(n: number, lineas: { pack: Variante; cantidad: number }[], id: string) {
  const t = TEXTOS[n];
  const volver = `${TIENDA}/?carrito=${id}&utm_source=mail&utm_medium=carrito&utm_campaign=recordatorio-${n + 1}`;
  const baja = `${TIENDA}/api/public/carrito?baja=${id}`;
  const total = lineas.reduce((a, l) => a + l.pack.precio * l.cantidad, 0);
  const filas = lineas
    .map(({ pack, cantidad }) => {
      const off = porcentajeOff(pack.tachado, pack.precio);
      return `<tr>
<td style="padding:10px 0;width:76px"><img src="${TIENDA}${pack.fotos[0].replace(".webp", "-chica.webp")}" width="64" height="64" alt="" style="display:block;border-radius:10px"></td>
<td style="padding:10px 8px;font-size:15px;color:#240d08"><strong>${cantidad} × ${escapar(pack.nombre)}</strong>${off ? `<br><span style="font-size:13px;color:#6d2900">${off}% OFF</span>` : ""}</td>
<td style="padding:10px 0;text-align:right;font-size:15px;color:#240d08;white-space:nowrap">${moneyAR(pack.precio * cantidad)}</td>
</tr>`;
    })
    .join("");
  const html = `<!doctype html><html lang="es"><body style="margin:0;background:#ece1cc;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px">
<tr><td style="padding:28px 24px 8px">
<img src="${TIENDA}/inicio/v2/logo-marron.webp" width="130" alt="Giapura" style="display:block;margin-bottom:22px">
<h1 style="margin:0 0 12px;font-size:23px;line-height:1.3;color:#4a1c05">${t.titulo}</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#240d08">${t.parrafo}</p>
</td></tr>
<tr><td style="padding:12px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6dcc4;border-bottom:1px solid #e6dcc4">${filas}</table>
<p style="margin:12px 0 0;text-align:right;font-size:16px;color:#240d08">Total sin envío: <strong>${moneyAR(total)}</strong></p></td></tr>
<tr><td align="center" style="padding:12px 24px 30px">
<a href="${volver}" style="display:inline-block;background:#4a1c05;color:#f5eedf;text-decoration:none;font-weight:bold;font-size:16px;padding:15px 30px;border-radius:999px">Terminar mi pedido</a>
</td></tr></table>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#6d2900">Te escribimos porque dejaste este mail al armar un pedido en giapura.com.ar.<br><a href="${baja}" style="color:#6d2900">No quiero recibir más estos recordatorios</a></p>
</td></tr></table></body></html>`;
  const texto = [
    t.titulo,
    "",
    t.parrafo,
    "",
    ...lineas.map((l) => `${l.cantidad} x ${l.pack.nombre}: ${moneyAR(l.pack.precio * l.cantidad)}`),
    `Total sin envío: ${moneyAR(total)}`,
    "",
    `Terminar mi pedido: ${volver}`,
    "",
    `No recibir más recordatorios: ${baja}`,
  ].join("\n");
  return { asunto: t.asunto, html, texto, baja };
}

export async function lineasDeCarrito(items: ItemCarrito[]) {
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" } });
  if (!config) return { config: null, lineas: [] };
  const packs = variantes(preciosDeConfig(config));
  const lineas = items.flatMap((i) => {
    const pack = packs.find((p) => p.id === i.skuId);
    return pack ? [{ pack, cantidad: i.cantidad }] : [];
  });
  return { config, lineas };
}

/** Programa los dos recordatorios y los anota en el carrito. */
export async function programarMails(carrito: { id: string; email: string; programadoAt: Date }, items: ItemCarrito[]) {
  const { config, lineas } = await lineasDeCarrito(items);
  if (!config || lineas.length === 0) return;
  const ids: string[] = [];
  for (const [n, horas] of ESPERAS_HORAS.entries()) {
    try {
      const mail = armarMail(n, lineas, carrito.id);
      ids.push(
        await enviarMail({
          para: carrito.email,
          ...mail,
          cuando: new Date(carrito.programadoAt.getTime() + horas * HORA),
          responderA: config.carritoResponderA,
          clave: `carrito-${carrito.id}-${carrito.programadoAt.getTime()}-${n}`,
        })
      );
    } catch (error) {
      console.error("No se pudo programar el recordatorio", error);
    }
  }
  await prisma.carritoAbandonado.update({ where: { id: carrito.id }, data: { mails: ids } });
}

export async function cancelarMails(mails: unknown) {
  if (Array.isArray(mails)) await Promise.all(mails.filter((m): m is string => typeof m === "string").map(cancelarMail));
}

/** Compró: se cancelan los recordatorios que todavía no salieron. */
export async function carritoComprado(email: string) {
  const carrito = await prisma.carritoAbandonado.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!carrito || carrito.compradoAt) return;
  await cancelarMails(carrito.mails);
  await prisma.carritoAbandonado.update({ where: { id: carrito.id }, data: { compradoAt: new Date(), mails: [] } });
}
