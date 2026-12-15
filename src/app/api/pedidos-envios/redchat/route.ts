import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { mailPedidosEnviados } from "@/lib/mails-pedido";
import { prisma } from "@/lib/db";
import { csvRedchat } from "@/lib/redchat";
import { requireOwnerSession } from "@/lib/session";

/**
 * Descarga los pedidos de /envios (Andreani y Flex), pagados y pendientes, para importarlos en RedChat,
 * y los pasa a Preparado para que no vuelvan a salir en el próximo archivo.
 * Es POST porque cambia datos.
 */
export async function POST() {
  if (!(await requireOwnerSession())) return new Response("No autorizado", { status: 401 });

  const pedidos = await prisma.zonaSurPedido.findMany({
    where: {
      canal: "ENVIOS",
      metodoEntrega: { in: ["ANDREANI", "FLEX"] },
      estado: "PENDIENTE",
      OR: [{ metodoPago: { not: "TARJETA" } }, { pagadoAt: { not: null } }],
    },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  });
  if (pedidos.length === 0) {
    return new Response(null, { status: 204 });
  }

  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  const archivo = csvRedchat(pedidos);
  // Solo los que entraron en el archivo: un pedido que llegue en este momento sigue pendiente.
  await prisma.zonaSurPedido.updateMany({
    where: { id: { in: pedidos.map((p) => p.id) }, estado: "PENDIENTE" },
    data: { estado: "PREPARADO" },
  });
  // Los clientes reciben el mail de "pedido enviado".
  const ids = pedidos.map((p) => p.id);
  after(() => mailPedidosEnviados(ids));
  revalidatePath("/pedidos-envios");

  return new Response(archivo, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="redchat-${hoy}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
