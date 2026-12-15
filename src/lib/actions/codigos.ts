"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { normalizarCodigo } from "@/lib/envios";

/** Público: qué porcentaje da un código (null si no existe o está pausado). */
export async function porcentajeDeCodigo(codigo: string): Promise<number | null> {
  const limpio = normalizarCodigo(codigo).slice(0, 30);
  if (!limpio) return null;
  const c = await prisma.codigoDescuento.findUnique({ where: { codigo: limpio } });
  return c?.activo ? c.porcentaje : null;
}

async function soloDueno() {
  const session = await getSession();
  if (!session || session.user.role !== "OWNER") throw new Error("No autorizado");
}

function refrescar() {
  revalidatePath("/envios");
  revalidatePath("/pedidos-envios/config");
}

export async function crearCodigo(formData: FormData) {
  await soloDueno();
  const codigo = normalizarCodigo(String(formData.get("codigo") ?? ""));
  const porcentaje = Number(formData.get("porcentaje"));
  if (!/^[A-Z0-9_-]{3,30}$/.test(codigo)) return { error: "El código lleva de 3 a 30 letras o números, sin acentos." };
  if (!Number.isInteger(porcentaje) || porcentaje < 1 || porcentaje > 90) return { error: "El descuento va de 1 a 90 %." };
  if (await prisma.codigoDescuento.findUnique({ where: { codigo } })) return { error: "Ese código ya existe." };
  await prisma.codigoDescuento.create({ data: { codigo, porcentaje, unUsoPorPersona: formData.get("unUsoPorPersona") === "on" } });
  refrescar();
  return { success: true };
}

export async function activarCodigo(id: string, activo: boolean) {
  await soloDueno();
  await prisma.codigoDescuento.update({ where: { id }, data: { activo } });
  refrescar();
}

/** Activa o saca la regla "un solo uso por persona" de un código (se reconoce por mail, teléfono o DNI). */
export async function cambiarUnUso(id: string, unUsoPorPersona: boolean) {
  await soloDueno();
  await prisma.codigoDescuento.update({ where: { id }, data: { unUsoPorPersona } });
  refrescar();
}

/** Deja un solo código en el popup; con null se apaga el popup. */
export async function elegirCodigoDelPopup(id: string | null) {
  await soloDueno();
  await prisma.$transaction([
    prisma.codigoDescuento.updateMany({ data: { enPopup: false } }),
    ...(id ? [prisma.codigoDescuento.update({ where: { id }, data: { enPopup: true } })] : []),
  ]);
  refrescar();
}

export async function borrarCodigo(id: string) {
  await soloDueno();
  await prisma.codigoDescuento.delete({ where: { id } });
  refrescar();
}
