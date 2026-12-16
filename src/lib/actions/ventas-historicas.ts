"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const texto = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

/** Carga ventas anteriores (pegadas como JSON). Las que ya estaban, por número de venta, se saltean. */
export async function importarVentas(_previo: { mensaje: string }, formData: FormData): Promise<{ mensaje: string }> {
  const session = await getSession();
  if (!session || session.user.role !== "OWNER") throw new Error("No autorizado");

  let filas: Record<string, unknown>[];
  try {
    filas = JSON.parse(String(formData.get("datos") ?? ""));
    if (!Array.isArray(filas)) throw new Error();
  } catch {
    return { mensaje: "Lo pegado no se puede leer. Copialo de nuevo, completo." };
  }

  const ventas = filas.flatMap((f) => {
    const numero = texto(f.numero, 40);
    const fecha = new Date(texto(f.fecha, 40));
    const total = Number(f.total);
    if (!numero || Number.isNaN(fecha.getTime()) || !(total > 0)) return [];
    const items = (Array.isArray(f.items) ? f.items : []).map((i: Record<string, unknown>) => ({
      nombre: texto(i.nombre),
      cantidad: Number(i.cantidad) || 0,
      subtotal: Number(i.subtotal) || 0,
    }));
    return [
      {
        numero,
        fecha,
        total,
        items,
        cliente: texto(f.cliente),
        email: texto(f.email).toLowerCase(),
        ciudad: texto(f.ciudad),
        provincia: texto(f.provincia),
        cp: texto(f.cp, 20),
        entrega: texto(f.entrega, 60),
      },
    ];
  });
  const { count } = await prisma.ventaHistorica.createMany({ data: ventas, skipDuplicates: true });
  revalidatePath("/pedidos-envios/estadisticas");
  return { mensaje: `Cargadas ${count}. Ya estaban ${ventas.length - count}. Sin monto o incompletas: ${filas.length - ventas.length}.` };
}
