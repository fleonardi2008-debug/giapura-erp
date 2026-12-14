import { createHash } from "node:crypto";
import { cookies, headers } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { direccionSegunHost } from "@/lib/dominio";
import { idDeNombre } from "@/lib/ofertas";

/**
 * Aviso de compras a Meta desde el servidor (API de conversiones). La clave (META_CAPI_TOKEN) se carga en Vercel; sin ella
 * solo queda el píxel del navegador. El mail, el teléfono y el nombre viajan cifrados (hash), como pide Meta.
 */
const API = "https://graph.facebook.com/v24.0";

export function avisoMetaActivo() {
  return Boolean(process.env.META_CAPI_TOKEN?.trim());
}

/** Lo que Meta usa para saber de qué anuncio vino. Hay que tomarlo cuando el cliente hace el pedido, no cuando se acredita. */
export async function datosParaMeta() {
  if (!avisoMetaActivo()) return undefined;
  const [c, h] = await Promise.all([cookies(), headers()]);
  return {
    fbp: c.get("_fbp")?.value.slice(0, 500) ?? null,
    fbc: c.get("_fbc")?.value.slice(0, 1000) ?? null,
    pagina: `${direccionSegunHost(h.get("host"))}/envios`,
    ip: h.get("x-forwarded-for")?.split(",")[0].trim() || null,
    agente: h.get("user-agent")?.slice(0, 500) ?? null,
  };
}

const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const llano = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[^a-zA-Z]/g, "")
    .toLowerCase();

/** 11 6884-3413 -> 5491168843413 */
export function telefonoInternacional(t: string) {
  const n = t.replace(/\D/g, "").replace(/^0+/, "");
  return n.startsWith("54") && n.length > 10 ? n : `549${n}`;
}

/** Le avisa a Meta una compra cobrada, una sola vez por pedido. Si falla, el próximo aviso de Mercado Pago lo reintenta. */
export async function avisarCompraAMeta(pedidoId: string) {
  const token = process.env.META_CAPI_TOKEN?.trim();
  if (!token) return;
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" }, select: { metaPixelId: true } });
  if (!config?.metaPixelId) return;

  // Mercado Pago y la página de vuelta pueden llegar juntos: avisa solo el primero que lo marca.
  const tomado = await prisma.zonaSurPedido.updateMany({
    where: { id: pedidoId, canal: "ENVIOS", metaAvisadoAt: null },
    data: { metaAvisadoAt: new Date() },
  });
  if (tomado.count === 0) return;

  try {
    const pedido = await prisma.zonaSurPedido.findUniqueOrThrow({ where: { id: pedidoId }, include: { items: true } });
    const nav = (pedido.metaDatos ?? {}) as Partial<Record<"fbp" | "fbc" | "ip" | "agente" | "pagina", string | null>>;
    const [nombre, ...apellidos] = pedido.clienteNombre.trim().split(/\s+/);
    const apellido = llano(apellidos.join(""));
    const res = await fetch(`${API}/${config.metaPixelId}/events`, {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        access_token: token,
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor((pedido.pagadoAt ?? pedido.createdAt).getTime() / 1000),
            event_id: pedido.id,
            action_source: "website",
            event_source_url: nav.pagina ?? `${direccionSegunHost(null)}/envios`,
            user_data: {
              em: [hash(pedido.clienteEmail.trim().toLowerCase())],
              ph: [hash(telefonoInternacional(pedido.clienteTelefono))],
              fn: [hash(llano(nombre))],
              ...(apellido ? { ln: [hash(apellido)] } : {}),
              ...(pedido.envioCiudad ? { ct: [hash(llano(pedido.envioCiudad))] } : {}),
              ...(pedido.envioCp ? { zp: [hash(pedido.envioCp)] } : {}),
              country: [hash("ar")],
              ...(nav.fbp ? { fbp: nav.fbp } : {}),
              ...(nav.fbc ? { fbc: nav.fbc } : {}),
              ...(nav.ip ? { client_ip_address: nav.ip } : {}),
              ...(nav.agente ? { client_user_agent: nav.agente } : {}),
            },
            custom_data: {
              currency: "ARS",
              value: Number(pedido.total),
              order_id: pedido.id,
              content_type: "product",
              contents: pedido.items.map((i) => ({ id: idDeNombre(i.nombre), quantity: i.cantidad, item_price: Number(i.precioUnitario) })),
            },
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Meta respondió ${res.status}: ${await res.text().catch(() => "")}`);
    // Ya no hacen falta: no se guardan de más.
    await prisma.zonaSurPedido.update({ where: { id: pedidoId }, data: { metaDatos: Prisma.DbNull } });
  } catch (error) {
    console.error("No se pudo avisar la compra a Meta", error);
    await prisma.zonaSurPedido.update({ where: { id: pedidoId }, data: { metaAvisadoAt: null } }).catch(() => {});
  }
}
