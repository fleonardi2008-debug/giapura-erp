import { prisma } from "@/lib/db";
import { csvRedchat } from "@/lib/redchat";
import { requireOwnerSession } from "@/lib/session";

/** Descarga los pedidos de /envios por Andreani, pagados y pendientes, para importarlos en RedChat. */
export async function GET() {
  if (!(await requireOwnerSession())) return new Response("No autorizado", { status: 401 });

  const pedidos = await prisma.zonaSurPedido.findMany({
    where: {
      canal: "ENVIOS",
      metodoEntrega: "ANDREANI",
      estado: "PENDIENTE",
      OR: [{ metodoPago: { not: "TARJETA" } }, { pagadoAt: { not: null } }],
    },
    orderBy: { createdAt: "asc" },
    include: { items: true },
  });
  if (pedidos.length === 0) {
    return new Response("No hay pedidos de Andreani pagados y pendientes para exportar.", {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
  return new Response(csvRedchat(pedidos), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="redchat-${hoy}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
