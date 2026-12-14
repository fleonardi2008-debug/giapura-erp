import { z } from "zod";
import { prisma } from "@/lib/db";

const corto = z
  .string()
  .nullish()
  .transform((t) => t?.trim().slice(0, 120) || null);

const esquema = z.object({
  id: z.uuid(),
  fuente: corto,
  campania: corto,
  anuncio: corto,
  paso: z.enum(["visita", "pack", "carrito", "pago"]),
});

const CAMPO = { pack: "vioPackAt", carrito: "carritoAt", pago: "pagoAt" } as const;
const ROBOT = /bot|crawl|spider|facebookexternalhit|preview|lighthouse|headless/i;

/** Público: anota una visita de /envios y hasta dónde llegó. */
export async function POST(request: Request) {
  const agente = request.headers.get("user-agent") ?? "";
  if (!agente || ROBOT.test(agente)) return new Response(null, { status: 204 });
  const r = esquema.safeParse(await request.json().catch(() => null));
  if (!r.success) return new Response(null, { status: 400 });
  const { id, fuente, campania, anuncio, paso } = r.data;

  await prisma.enviosVisita.createMany({
    data: [{ id, fuente: fuente ?? "directo", campania, anuncio, celular: /Mobi|Android|iPhone/i.test(agente) }],
    skipDuplicates: true,
  });
  if (paso !== "visita") {
    const campo = CAMPO[paso];
    await prisma.enviosVisita.updateMany({ where: { id, [campo]: null }, data: { [campo]: new Date() } });
  }
  return new Response(null, { status: 204 });
}
