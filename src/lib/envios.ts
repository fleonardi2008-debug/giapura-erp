import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";

/** Desde este monto en packs, el envío no se cobra (Flex y Andreani). */
export const ENVIO_GRATIS_DESDE = 60000;

/** Los códigos se guardan y se comparan en mayúsculas y sin espacios. */
export function normalizarCodigo(codigo: string): string {
  return codigo.trim().toUpperCase().replace(/\s+/g, "");
}

/** Precio de un pack con un descuento en porcentaje (redondeado al peso). */
export function conDescuento(precio: number, porcentaje: number): number {
  return precio - Math.round((precio * porcentaje) / 100);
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

type Persona = { clienteEmail: string; clienteTelefono: string; clienteDni: string | null };

/** El mail sin mayúsculas ni el "+algo"; en Gmail tampoco cuentan los puntos (llegan a la misma casilla). */
function mailDePersona(mail: string): string {
  const [usuario, dominio = ""] = mail.trim().toLowerCase().split("@");
  const base = usuario.split("+")[0];
  const gmail = dominio === "gmail.com" || dominio === "googlemail.com";
  return gmail ? `${base.replace(/\./g, "")}@gmail.com` : `${base}@${dominio}`;
}

/**
 * ¿Son la misma persona? Alcanza con que coincida el mail, el DNI o el teléfono. Del teléfono se miran los
 * últimos 8 números, así da igual si lo escribió con +54 9, con 11 o con 15.
 */
export function mismaPersona(a: Persona, b: Persona): boolean {
  const tel = (t: string) => t.replace(/\D/g, "").slice(-8);
  const dni = (d: string | null) => d?.replace(/\D/g, "") ?? "";
  return (
    mailDePersona(a.clienteEmail) === mailDePersona(b.clienteEmail) ||
    (tel(a.clienteTelefono).length === 8 && tel(a.clienteTelefono) === tel(b.clienteTelefono)) ||
    (dni(a.clienteDni).length >= 7 && dni(a.clienteDni) === dni(b.clienteDni))
  );
}
