/** El dominio de la tienda: muestra solo /envios. El ERP sigue en giapura-erp.vercel.app. */
export const DOMINIO_TIENDA = "giapura.com.ar";
const DOMINIO_ERP = "giapura-erp.vercel.app";

export function esDominioTienda(host: string | null | undefined) {
  const limpio = (host ?? "").toLowerCase().split(":")[0];
  return limpio === DOMINIO_TIENDA || limpio === `www.${DOMINIO_TIENDA}`;
}

/** Dirección a la que vuelve el cliente: el mismo dominio por el que entró, si es el de la tienda. */
export function direccionSegunHost(host: string | null | undefined) {
  return `https://${esDominioTienda(host) ? host!.toLowerCase() : DOMINIO_ERP}`;
}
