/** Recordatorios por mail de los carritos sin terminar. Solo servidor. */
import { prisma } from "@/lib/db";
import { cancelarMail, enviarMail } from "@/lib/mail";
import { preciosDeConfig, variantes } from "@/lib/ofertas";

export const TIENDA = "https://www.giapura.com.ar";
const HORA = 60 * 60 * 1000;

export type ItemCarrito = { skuId: string; cantidad: number };
/** Cuándo sale cada recordatorio, contado desde que dejó el mail. */
export const ESPERAS_HORAS = [1, 24, 72];

type Parrafo = string | { link: string };
const TEXTOS: { asunto: string; vista: string; cuerpo: Parrafo[]; link: string }[] = [
  {
    asunto: "te quedó un frasco en el carrito",
    vista: "Te lo dejé tal cual lo armaste.",
    cuerpo: [
      "Hola, soy Fran.",
      "Vi que empezaste una compra en la web y quedó por la mitad.",
      "Te dejé el carrito tal cual lo armaste, por si fue el wifi, el colectivo o tuviste que dejar el celu por lo que sea.",
      { link: "Terminar mi compra" },
      "Si algo de la web te trabó o tenés una duda, respondé este mail. Lo leo yo.",
      "Fran",
    ],
    link: "Terminar mi compra",
  },
  {
    asunto: "lo que más me preguntan antes de comprar",
    vista: "Tu carrito sigue ahí.",
    cuerpo: [
      "Hola, soy Fran.",
      "Tu carrito sigue ahí. Te dejo lo que más me preguntan, por si era tu duda:",
      "Qué tiene: el de 350 g es 100% maní. Uso el maní que yo elegiría comer, no el más barato.",
      "Cómo llega: enviamos a todo el país. En Capital despachamos los martes y viernes, y desde ahí te llega en 24 a 48 h.",
      "Y un dato: en una degustación a ciegas, 10 de cada 12 personas eligieron Giapura.",
      { link: "Volver a mi carrito" },
      "Fran",
    ],
    link: "Volver a mi carrito",
  },
  {
    asunto: "último mail sobre tu carrito",
    vista: "Empecé Giapura en mi casa con una minipimer.",
    cuerpo: [
      "Hola, soy Fran.",
      "Empecé Giapura en mi casa con una minipimer y repartiendo en bici. Hoy se hace en una fábrica, pero el maní lo sigo eligiendo yo.",
      "Te recuerdo que por las fiestas tenemos hasta un 30% de descuento en los productos, si fuera vos, aprovecharía ahora.",
      "Si no es el momento, todo bien. Este es el último mail que te mando sobre este carrito.",
      { link: "Quiero mi frasco" },
      "Fran",
    ],
    link: "Quiero mi frasco",
  },
];

function escapar(t: string) {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** El mail número `n` (0, 1 o 2): texto simple, sin fotos ni botones, como escrito a mano. */
export function armarMail(n: number, id: string) {
  const t = TEXTOS[n];
  const volver = `${TIENDA}/?carrito=${id}&utm_source=mail&utm_medium=carrito&utm_campaign=recordatorio-${n + 1}`;
  const baja = `${TIENDA}/api/public/carrito?baja=${id}`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"></head><body style="margin:0;padding:16px;background:#ffffff;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#222222">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapar(t.vista)}</div>
${t.cuerpo.map((p) => `<p style="margin:0 0 16px">${typeof p === "string" ? escapar(p) : `<a href="${volver}">${escapar(p.link)}</a>`}</p>`).join("\n")}
<p style="margin:8px 0 0"><img src="${TIENDA}/inicio/v2/logo-mail.png" width="110" alt="Giapura" style="display:block;border:0;margin:0 0 4px"></p>
<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#777777">Te escribí porque dejaste tu mail al armar un pedido en giapura.com.ar. <a href="${baja}" style="color:#777777">No quiero recibir más estos recordatorios</a>.</p>
</body></html>`;
  const texto = [
    ...t.cuerpo.map((p) => (typeof p === "string" ? p : `${p.link}: ${volver}`)),
    "",
    `No quiero recibir más estos recordatorios: ${baja}`,
  ].join("\n\n");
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

/** Programa los tres recordatorios y los anota en el carrito. */
export async function programarMails(carrito: { id: string; email: string; programadoAt: Date }, items: ItemCarrito[]) {
  const { config, lineas } = await lineasDeCarrito(items);
  if (!config || lineas.length === 0) return;
  const ids: string[] = [];
  for (const [n, horas] of ESPERAS_HORAS.entries()) {
    try {
      const mail = armarMail(n, carrito.id);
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
