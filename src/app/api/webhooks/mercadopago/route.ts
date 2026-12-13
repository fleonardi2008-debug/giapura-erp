import { confirmarPago, mercadoPagoActivo } from "@/lib/mercadopago";

/** Aviso de Mercado Pago de que una orden cambió (tema "order", se configura en el panel de la aplicación). Solo trae el número: el estado real se le pregunta a Mercado Pago. */
export async function POST(request: Request) {
  if (!mercadoPagoActivo()) return new Response("Sin configurar", { status: 200 });
  const params = new URL(request.url).searchParams;
  const cuerpo = (await request.json().catch(() => null)) as { type?: string; data?: { id?: string | number } } | null;
  const tipo = cuerpo?.type ?? params.get("type") ?? params.get("topic");
  const id = String(cuerpo?.data?.id ?? params.get("data.id") ?? params.get("id") ?? "");
  if (tipo !== "order" || !id) return new Response("Ignorado", { status: 200 });
  try {
    await confirmarPago(id);
  } catch (error) {
    // Con un 500 Mercado Pago vuelve a avisar más tarde.
    console.error("No se pudo confirmar el pago de Mercado Pago", error);
    return new Response("Reintentar", { status: 500 });
  }
  return new Response("OK", { status: 200 });
}
