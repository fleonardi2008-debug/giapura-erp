import { prisma } from "@/lib/db";

/**
 * Mercado Pago (Checkout Pro) para pagar con tarjeta en /envios. La clave (MP_ACCESS_TOKEN) se carga en Vercel;
 * si no está, la página no ofrece tarjeta. Los datos de la tarjeta nunca pasan por acá: se pagan en Mercado Pago.
 */
const API = "https://api.mercadopago.com";

export function mercadoPagoActivo() {
  return Boolean(process.env.MP_ACCESS_TOKEN?.trim());
}

function direccionDelSitio() {
  return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || "giapura-erp.vercel.app"}`;
}

async function mp(ruta: string, init?: RequestInit) {
  const res = await fetch(`${API}${ruta}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN?.trim()}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}: ${await res.text().catch(() => "")}`);
  return res.json();
}

/** Crea el cobro de un pedido y devuelve la dirección de Mercado Pago donde el cliente paga. */
export async function crearCobro(pedido: {
  id: string;
  email: string;
  items: { nombre: string; cantidad: number; precioUnitario: number }[];
  costoEnvio: number;
}): Promise<string> {
  const sitio = direccionDelSitio();
  const volver = `${sitio}/envios/pago`;
  const datos = (await mp("/checkout/preferences", {
    method: "POST",
    body: JSON.stringify({
      items: [
        ...pedido.items.map((i) => ({ title: i.nombre, quantity: i.cantidad, unit_price: i.precioUnitario, currency_id: "ARS" })),
        { title: "Envío", quantity: 1, unit_price: pedido.costoEnvio, currency_id: "ARS" },
      ],
      payer: { email: pedido.email },
      external_reference: pedido.id,
      back_urls: { success: volver, failure: volver, pending: volver },
      auto_return: "approved",
      notification_url: `${sitio}/api/webhooks/mercadopago`,
      statement_descriptor: "GIAPURA",
    }),
  })) as { init_point?: string };
  if (!datos.init_point) throw new Error("Mercado Pago no devolvió la dirección de pago");
  return datos.init_point;
}

/**
 * Pregunta a Mercado Pago por un pago (nunca se confía en lo que llega por la dirección o por el aviso) y, si está
 * aprobado y alcanza el total, marca el pedido como pagado. Si después se devuelve o se desconoce, se desmarca.
 */
export async function confirmarPago(paymentId: string): Promise<{ estado: string; pedidoId: string | null }> {
  if (!/^\d{1,30}$/.test(paymentId)) return { estado: "desconocido", pedidoId: null };
  const pago = (await mp(`/v1/payments/${paymentId}`)) as {
    status: string;
    external_reference: string | null;
    transaction_amount: number;
    currency_id: string;
  };
  const pedido = pago.external_reference
    ? await prisma.zonaSurPedido.findUnique({ where: { id: pago.external_reference } })
    : null;
  if (!pedido || pedido.metodoPago !== "TARJETA") return { estado: pago.status, pedidoId: null };

  if (pago.status === "approved") {
    if (pago.currency_id !== "ARS" || pago.transaction_amount < Number(pedido.total) - 0.5) {
      return { estado: "monto_distinto", pedidoId: pedido.id };
    }
    if (!pedido.pagadoAt) {
      await prisma.zonaSurPedido.update({ where: { id: pedido.id }, data: { pagadoAt: new Date(), mpPagoId: paymentId } });
    }
  } else if (["refunded", "charged_back", "cancelled"].includes(pago.status) && pedido.mpPagoId === paymentId) {
    await prisma.zonaSurPedido.update({ where: { id: pedido.id }, data: { pagadoAt: null } });
  }
  return { estado: pago.status, pedidoId: pedido.id };
}
