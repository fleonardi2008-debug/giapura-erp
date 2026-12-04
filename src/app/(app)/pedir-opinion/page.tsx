import { prisma } from "@/lib/db";
import { ListaPedirOpinion } from "@/components/zona-sur/lista-pedir-opinion";
import { telefonoParaWhatsapp } from "@/lib/zona-sur-colegio";

export const dynamic = "force-dynamic";

/**
 * Personas a las que se les pide opinión sobre el producto: las que tienen algún pedido entregado en Zona Sur
 * o en IMPA (no Eco YPF). Una fila por teléfono, aunque hayan hecho varios pedidos.
 */
export default async function PedirOpinionPage() {
  const pedidos = await prisma.zonaSurPedido.findMany({
    where: { estado: "ENTREGADO", canal: { not: "ECOYPF" } },
    orderBy: { createdAt: "asc" },
    select: { clienteNombre: true, clienteTelefono: true, metodoEntrega: true },
  });

  const porTelefono = new Map<string, { nombre: string; telefono: string; origenes: Set<string>; pedidos: number }>();
  for (const p of pedidos) {
    const tel = p.clienteTelefono?.trim();
    if (!tel) continue;
    const clave = telefonoParaWhatsapp(tel);
    const origen = p.metodoEntrega === "RETIRO_IMPA" ? "IMPA" : "Zona Sur";
    const actual = porTelefono.get(clave);
    if (actual) {
      actual.origenes.add(origen);
      actual.pedidos++;
    } else {
      porTelefono.set(clave, { nombre: p.clienteNombre, telefono: tel, origenes: new Set([origen]), pedidos: 1 });
    }
  }
  const personas = [...porTelefono.entries()]
    .map(([clave, x]) => ({ clave, nombre: x.nombre, telefono: x.telefono, origen: [...x.origenes].join(" y "), pedidos: x.pedidos }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Pedir opinión</h1>
        <p className="text-muted-foreground">
          Las {personas.length} personas con algún pedido entregado en Zona Sur o IMPA. Tocá &quot;Mandar por WhatsApp&quot;
          y se abre el chat con el mensaje ya escrito con su nombre; solo tenés que enviarlo.
        </p>
      </div>
      <ListaPedirOpinion personas={personas} />
    </div>
  );
}
