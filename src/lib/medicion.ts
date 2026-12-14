/** Medición de /envios en el navegador: píxel de Meta y estadísticas propias. Si algo falla, la página sigue igual. */

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState: boolean;
};
type Ventana = Window & { fbq?: Fbq; _fbq?: Fbq };

export type Producto = { id: string; cantidad: number; precio: number };
export type Paso = "visita" | "pack" | "carrito" | "pago";

const CLAVE = "gia_visita_v1";

/** Carga el píxel una sola vez y registra la visita de la página. */
export function iniciarPixel(pixelId: string) {
  const w = window as Ventana;
  if (w.fbq) return;
  const fbq = ((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }) as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  // Abrir una ficha o el carrito agrega un paso al historial: sin esto, Meta lo contaría como otra página vista.
  fbq.disablePushState = true;
  w.fbq = w._fbq = fbq;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(s);
  fbq("init", pixelId);
  fbq("track", "PageView");
}

/** Le avisa un evento a Meta. `eventId` evita que la compra se cuente dos veces (navegador y servidor). */
export function medirMeta(evento: "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase", productos: Producto[], total?: number, eventId?: string) {
  try {
    (window as Ventana).fbq?.(
      "track",
      evento,
      {
        currency: "ARS",
        value: total ?? productos.reduce((a, p) => a + p.precio * p.cantidad, 0),
        content_type: "product",
        content_ids: productos.map((p) => p.id),
        contents: productos.map((p) => ({ id: p.id, quantity: p.cantidad, item_price: p.precio })),
        num_items: productos.reduce((a, p) => a + p.cantidad, 0),
      },
      eventId ? { eventID: eventId } : undefined
    );
  } catch {}
}

/** De dónde viene: lo que diga el link del anuncio y, si no dice nada, la página anterior. */
function origen() {
  const q = new URLSearchParams(location.search);
  let fuente = q.get("utm_source")?.trim().toLowerCase();
  if (!fuente) {
    let host = "";
    try {
      host = new URL(document.referrer).hostname.replace(/^www\./, "");
    } catch {}
    if (host === location.hostname) host = "";
    if (host.includes("instagram")) fuente = "instagram";
    else if (host.includes("facebook")) fuente = "facebook";
    else if (host.includes("google")) fuente = "google";
    else if (q.has("fbclid")) fuente = "facebook o instagram";
    else fuente = host || "directo";
  }
  return { fuente, campania: q.get("utm_campaign"), anuncio: q.get("utm_content") };
}

type Guardado = { id: string; fuente: string; campania: string | null; anuncio: string | null; pasos: Paso[] };
let enMemoria: Guardado | null = null;

function leer(): Guardado {
  if (enMemoria) return enMemoria;
  try {
    const g = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null") as Guardado | null;
    if (g?.id) return (enMemoria = g);
  } catch {}
  return (enMemoria = { id: crypto.randomUUID(), ...origen(), pasos: [] });
}

/** Número de esta visita, para saber de qué anuncio salió cada pedido. */
export function visitaId() {
  try {
    return leer().id;
  } catch {
    return "";
  }
}

/** Anota hasta dónde llegó la visita (cada paso una sola vez). */
export function medirPaso(paso: Paso) {
  try {
    const g = leer();
    if (g.pasos.includes(paso)) return;
    g.pasos.push(paso);
    try {
      sessionStorage.setItem(CLAVE, JSON.stringify(g));
    } catch {}
    const { id, fuente, campania, anuncio } = g;
    void fetch("/api/public/visita", {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, fuente, campania, anuncio, paso }),
    }).catch(() => {});
  } catch {}
}
