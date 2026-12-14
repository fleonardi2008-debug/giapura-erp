"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

/** Guarda el número del píxel de Meta de /envios; vacío lo apaga. */
export async function guardarPixel(formData: FormData) {
  const session = await getSession();
  if (!session || session.user.role !== "OWNER") throw new Error("No autorizado");
  const metaPixelId = String(formData.get("metaPixelId") ?? "").replace(/\s/g, "");
  if (metaPixelId && !/^\d{10,20}$/.test(metaPixelId)) return { error: "El número del píxel lleva solo números (unos 15 o 16)." };
  const datos = { metaPixelId: metaPixelId || null };
  await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton", ...datos }, update: datos });
  revalidatePath("/envios");
  revalidatePath("/pedidos-envios/config");
  return { success: true };
}
