import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";

/** Desde este monto en packs, el envío no se cobra (Flex y Andreani). */
export const ENVIO_GRATIS_DESDE = 60000;

/** Código de descuento del popup: 10% sobre los packs (no sobre el envío). */
export const CUPON = { codigo: "GIA10", porcentaje: 10 };

export function cuponValido(codigo: string): boolean {
  return codigo.trim().toUpperCase() === CUPON.codigo;
}

/** Precio de un pack con el cupón aplicado (redondeado al peso). */
export function conCupon(precio: number): number {
  return precio - Math.round((precio * CUPON.porcentaje) / 100);
}

export type FormaEnvio = "FLEX" | "DOMICILIO" | "SUCURSAL";

/** ¿El código postal entra en la zona de Flex? `rangos`: un número o un rango "1000-1499" por línea. */
export function cpEnAmba(codigoPostal: string, rangos: string): boolean {
  const cp = numeroDeCodigoPostal(codigoPostal);
  if (cp === null) return false;
  return rangos.split(/\r?\n/).some((linea) => {
    const m = linea.trim().match(/^(\d{4})(?:\s*-\s*(\d{4}))?$/);
    if (!m) return false;
    const desde = Number(m[1]);
    return cp >= desde && cp <= Number(m[2] ?? desde);
  });
}

/** Líneas de la zona de Flex que no se entienden (para avisar antes de guardar). */
export function lineasCpInvalidas(rangos: string): string[] {
  return rangos
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^\d{4}(\s*-\s*\d{4})?$/.test(l));
}

export const NOMBRE_FORMA: Record<FormaEnvio, string> = {
  FLEX: "Flex a domicilio con envío protegido",
  DOMICILIO: "Andreani a domicilio con envío protegido",
  SUCURSAL: "Andreani a sucursal con envío protegido",
};
