import { headers } from "next/headers";
import { after } from "next/server";
import { prisma } from "@/lib/db";
import { direccionSegunHost } from "@/lib/dominio";
import { avisarCompraAMeta } from "@/lib/meta";
import { carritoComprado } from "@/lib/carrito";
import { mailPedidoConfirmado } from "@/lib/mails-pedido";

/**
 * Mercado Pago (Checkout Pro con la API de Orders) para pagar con tarjeta en /envios. La clave (MP_ACCESS_TOKEN) se carga en Vercel;
 * si no está, la página no ofrece tarjeta. Los datos de la tarjeta nunca pasan por acá: se pagan en Mercado Pago.
 */
const API = "https://api.mercadopago.com";

export function mercadoPagoActivo() {
  return Boolean(process.env.MP_ACCESS_TOKEN?.trim());
}

async function mp(ruta: string, init?: RequestInit) {
  const res = await fetch(`${API}${ruta}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: {
      Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN?.trim()}`,
      "Content-Type": "application/json",
      ...(init?.headers as Record<string, string> | undefined),
    },
  });
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}: ${await res.text().catch(() => "")}`);
  return res.json();
}

/** Crea la orden de cobro de un pedido y devuelve la dirección de Mercado Pago donde el cliente paga. */
export async function crearCobro(pedido: {
  id: string;
  email: string;
  items: { nombre: string; cantidad: number; precioUnitario: number }[];
  costoEnvio: number;
}): Promise<string> {
  const volver = `${direccionSegunHost((await headers()).get("host"))}/envios/pago`;
  const items = [
    ...pedido.items.map((i) => ({ title: i.nombre.slice(0, 256), quantity: i.cantidad, unit_price: i.precioUnitario.toFixed(2) })),
    ...(pedido.costoEnvio > 0 ? [{ title: "Envío", quantity: 1, unit_price: pedido.costoEnvio.toFixed(2) }] : []),
  ];
  // El total tiene que ser exactamente la suma de los renglones.
  const total = items.reduce((a, i) => a + Number(i.unit_price) * i.quantity, 0);
  const orden = (await mp("/v1/orders", {
    method: "POST",
    headers: { "X-Idempotency-Key": pedido.id },
    body: JSON.stringify({
      type: "online",
      processing_mode: "manual",
      capture_mode: "automatic_async",
      total_amount: total.toFixed(2),
      external_reference: pedido.id,
      payer: { email: pedido.email },
      items,
      config: {
        statement_descriptor: "GIAPURA",
        online: { success_url: volver, failure_url: volver, pending_url: volver, auto_return: "approved" },
      },
    }),
  })) as { id?: string; checkout_url?: string };
  if (!orden.id || !orden.checkout_url) throw new Error("Mercado Pago no devolvió la dirección de pago");
  await prisma.zonaSurPedido.update({ where: { id: pedido.id }, data: { mpPagoId: orden.id } });
  return orden.checkout_url;
}

/** Qué pasó con el pago de una orden. */
export type EstadoPago = "approved" | "pending" | "failed" | "monto_distinto" | "desconocido";

/**
 * Pregunta a Mercado Pago por una orden (nunca se confía en lo que llega por la dirección o por el aviso) y, si está
 * acreditada y alcanza el total, marca el pedido como pagado. Si después se devuelve o se desconoce, se desmarca.
 */
export async function confirmarPago(orderId: string): Promise<{ estado: EstadoPago; pedidoId: string | null }> {
  if (!/^[A-Za-z0-9_-]{5,64}$/.test(orderId)) return { estado: "desconocido", pedidoId: null };
  const orden = (await mp(`/v1/orders/${orderId}`)) as {
    status: string;
    status_detail?: string;
    external_reference?: string | null;
    total_amount?: string;
    total_paid_amount?: string;
    currency?: string;
  };
  const pedido = orden.external_reference
    ? await prisma.zonaSurPedido.findUnique({ where: { id: orden.external_reference } })
    : null;
  if (!pedido || pedido.metodoPago !== "TARJETA") return { estado: "desconocido", pedidoId: null };

  // "processed" = cobrado (una devolución parcial sigue contando como cobrado).
  if (orden.status === "processed") {
    const pagado = Number(orden.total_paid_amount ?? orden.total_amount ?? 0);
    if ((orden.currency && orden.currency !== "ARS") || pagado < Number(pedido.total) - 0.5) {
      return { estado: "monto_distinto", pedidoId: pedido.id };
    }
    if (!pedido.pagadoAt) {
      await prisma.zonaSurPedido.update({ where: { id: pedido.id }, data: { pagadoAt: new Date(), mpPagoId: orderId } });
    }
    if (pedido.canal === "ENVIOS" && !pedido.metaAvisadoAt) after(() => avisarCompraAMeta(pedido.id));
    if (pedido.canal === "ENVIOS") {
      after(() => carritoComprado(pedido.clienteEmail));
      after(() => mailPedidoConfirmado(pedido.id));
    }
    return { estado: "approved", pedidoId: pedido.id };
  }
  if (["refunded", "charged_back", "canceled", "expired"].includes(orden.status) && pedido.mpPagoId === orderId) {
    await prisma.zonaSurPedido.update({ where: { id: pedido.id }, data: { pagadoAt: null } });
  }
  const enCurso = orden.status === "processing" || orden.status === "action_required";
  return { estado: enCurso ? "pending" : "failed", pedidoId: pedido.id };
}
