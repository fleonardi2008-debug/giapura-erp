"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { armarMail, cancelarMails, programarMails } from "@/lib/carrito";
import { armarMailConfirmado, armarMailEnviado, datosDeEjemplo } from "@/lib/mails-pedido";
import { enviarMail, mailActivo } from "@/lib/mail";

const HORA = 60 * 60 * 1000;
/** Resend deja mandar 100 por día en el plan gratis: con tres mails por carrito, se frena antes. */
const CARRITOS_POR_DIA = 30;

const datos = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  items: z.array(z.object({ skuId: z.string().min(1).max(20), cantidad: z.number().int().positive().max(50) })).min(1).max(20),
});

/**
 * Público: la pantalla de pago avisa el mail y lo que hay en el carrito. Programa los recordatorios, con estas trabas
 * para que no se pueda usar para molestar: un ciclo por mail cada 7 días, tope diario y nada si pidió la baja.
 */
export async function guardarCarrito(email: string, items: { skuId: string; cantidad: number }[]) {
  const parsed = datos.safeParse({ email, items });
  if (!parsed.success) return;
  const d = parsed.data;
  const ahora = new Date();
  const hace = (horas: number) => new Date(ahora.getTime() - horas * HORA);

  const previo = await prisma.carritoAbandonado.findUnique({ where: { email: d.email } });
  const carrito = await prisma.carritoAbandonado.upsert({
    where: { email: d.email },
    create: { email: d.email, items: d.items },
    update: { items: d.items },
  });
  if (carrito.bajaAt || !mailActivo()) return;
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" } });
  if (!config?.carritoActivo) return;
  // Quien compró hace poco no necesita recordatorio.
  if (carrito.compradoAt && carrito.compradoAt > hace(7 * 24)) return;

  const reciente = previo?.programadoAt && previo.programadoAt > hace(7 * 24) && !previo.compradoAt;
  if (reciente) {
    const cambio = JSON.stringify(previo.items) !== JSON.stringify(d.items);
    // Solo se rehacen si cambió el pedido y todavía no salió el primero.
    if (!cambio || previo.programadoAt! < hace(1)) return;
  } else if ((await prisma.carritoAbandonado.count({ where: { programadoAt: { gt: hace(24) } } })) >= CARRITOS_POR_DIA) {
    return;
  }

  // Si llegan dos avisos juntos, programa uno solo.
  const tomado = await prisma.carritoAbandonado.updateMany({
    where: { id: carrito.id, programadoAt: carrito.programadoAt },
    data: { programadoAt: ahora, compradoAt: null, volvioAt: null, mails: [] },
  });
  if (tomado.count === 0) return;
  await cancelarMails(carrito.mails);
  await programarMails({ id: carrito.id, email: d.email, programadoAt: ahora }, d.items);
}

async function soloDueno() {
  const session = await getSession();
  if (!session || session.user.role !== "OWNER") throw new Error("No autorizado");
}

export async function guardarCarritoConfig(formData: FormData) {
  await soloDueno();
  const responder = String(formData.get("carritoResponderA") ?? "").trim();
  if (responder && !z.email().safeParse(responder).success) return { error: "La casilla para las respuestas no parece un mail." };
  const datos = {
    carritoActivo: formData.get("carritoActivo") === "on",
    mailsPedidoActivo: formData.get("mailsPedidoActivo") === "on",
    carritoResponderA: responder || null,
  };
  await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton", ...datos }, update: datos });
  revalidatePath("/pedidos-envios/config");
  return { success: true };
}

/** Manda ya los tres recordatorios y los dos mails de pedido de ejemplo a la casilla que escribas, para ver cómo quedan. */
export async function probarMailsCarrito(formData: FormData) {
  await soloDueno();
  const para = z.email().safeParse(String(formData.get("para") ?? "").trim());
  if (!para.success) return { error: "Escribí un mail para la prueba." };
  if (!mailActivo()) return { error: "Todavía falta cargar la clave de Resend en Vercel." };
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" } });
  if (!config) return { error: "Primero guardá los precios." };
  try {
    const mails: { asunto: string; html: string; texto: string; baja?: string }[] = [0, 1, 2].map((n) => armarMail(n, "prueba"));
    mails.push(armarMailConfirmado(datosDeEjemplo()), armarMailEnviado(datosDeEjemplo()));
    for (const mail of mails) {
      await enviarMail({ para: para.data, ...mail, asunto: `[Prueba] ${mail.asunto}`, responderA: config.carritoResponderA });
    }
  } catch (error) {
    console.error("Falló el mail de prueba", error);
    return { error: `No se pudo mandar: ${error instanceof Error ? error.message.slice(0, 160) : "error"}` };
  }
  return { success: true };
}
