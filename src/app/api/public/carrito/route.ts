import { prisma } from "@/lib/db";
import { cancelarMails } from "@/lib/carrito";

/** Baja de los recordatorios de carrito (el link al pie de cada mail). */
function pagina(cuerpo: string) {
  return new Response(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Giapura</title></head><body style="margin:0;background:#ece1cc;color:#240d08;font-family:Arial,sans-serif;text-align:center;padding:80px 24px">${cuerpo}</body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

const idDe = (request: Request) => (new URL(request.url).searchParams.get("baja") ?? "").replace(/[^a-z0-9]/gi, "").slice(0, 40);

// Entrar al link solo muestra el botón: algunos correos abren los links solos para revisarlos.
export function GET(request: Request) {
  return pagina(
    `<h1>¿No querés más recordatorios?</h1><form method="post" action="/api/public/carrito?baja=${idDe(request)}"><button style="background:#4a1c05;color:#f5eedf;border:0;border-radius:999px;padding:15px 30px;font-size:16px;cursor:pointer">Sí, no me escriban más</button></form>`
  );
}

export async function POST(request: Request) {
  const carrito = await prisma.carritoAbandonado.findUnique({ where: { id: idDe(request) } });
  if (carrito) {
    await cancelarMails(carrito.mails);
    await prisma.carritoAbandonado.update({ where: { id: carrito.id }, data: { bajaAt: new Date(), mails: [] } });
  }
  return pagina("<h1>Listo</h1><p>No te vamos a mandar más recordatorios.</p>");
}
