import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { esDominioTienda } from "@/lib/dominio";

const RUTA_FABRICA = "/produccion";
// Además de Producción, el operador arma los pedidos (fulfillment): ve e imprime las etiquetas de Zona Sur.
const RUTAS_OPERADOR = [RUTA_FABRICA, "/etiquetas", "/imprimir-etiquetas"];

export async function proxy(request: NextRequest) {
  // En el dominio de la tienda no hay ERP: la portada es /envios y los links viejos de Shopify
  // (/products, /collections, /cart...) llevan a la portada, conservando los datos del anuncio.
  if (esDominioTienda(request.headers.get("host"))) {
    const url = request.nextUrl.clone();
    if (url.pathname === "/") {
      url.pathname = "/envios";
      return NextResponse.rewrite(url);
    }
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  // El operador de fábrica tiene un login limitado: solo ve /produccion y las etiquetas, sin costos,
  // plata ni el resto del sistema. Un Server Action llega acá como POST a la URL de
  // la página actual, así que esto también bloquea que dispare la acción de otra ruta.
  if (
    token.role === "OPERADOR" &&
    !RUTAS_OPERADOR.some((ruta) => request.nextUrl.pathname === ruta || request.nextUrl.pathname.startsWith(ruta + "/"))
  ) {
    return NextResponse.redirect(new URL(RUTA_FABRICA, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // api/webhooks y api/cron quedan fuera del login: los llama Tienda Nube y Vercel Cron,
  // no un usuario con sesión. Cada uno valida su propia autenticidad (firma HMAC y
  // CRON_SECRET respectivamente). api/public es de lectura y lo consume la landing
  // (otro dominio), así que tampoco pasa por login. zona-sur e impa son las páginas públicas
  // donde un cliente (sin cuenta del ERP) hace su pedido, así que tampoco pasan por login.
  // branding son archivos estáticos (logo, etc.) que esa misma página pública necesita
  // poder cargar sin sesión.
  matcher: [
    "/((?!api/auth|api/webhooks|api/cron|api/public|zona-sur|impa|ecoypf|envios|inicio/|branding|login|_next/static|_next/image|favicon.ico).*)",
  ],
};
