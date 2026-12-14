import { prisma } from "@/lib/db";
import { idDeNombre } from "@/lib/ofertas";
import { confirmarPago, mercadoPagoActivo } from "@/lib/mercadopago";
import { IrAWhatsapp } from "@/components/zona-sur/ir-a-whatsapp";
import { MedirCompra } from "@/components/zona-sur/medicion";

export const dynamic = "force-dynamic";

/** A donde vuelve el cliente después de pagar en Mercado Pago. */
export default async function PagoPage({ searchParams }: { searchParams: Promise<{ order_id?: string; external_reference?: string }> }) {
  const params = await searchParams;
  // Mercado Pago devuelve el número de orden; si no viene, se usa el que se guardó al crearla.
  let orderId = params.order_id ?? "";
  if (!orderId && params.external_reference) {
    const guardado = await prisma.zonaSurPedido.findUnique({
      where: { id: params.external_reference },
      select: { mpPagoId: true },
    });
    orderId = guardado?.mpPagoId ?? "";
  }
  let resultado: { estado: string; pedidoId: string | null } = { estado: "desconocido", pedidoId: null };
  if (mercadoPagoActivo() && orderId) {
    try {
      resultado = await confirmarPago(orderId);
    } catch (error) {
      console.error("No se pudo consultar el pago", error);
    }
  }
  const aprobado = resultado.estado === "approved" && resultado.pedidoId;

  // El mensaje con los datos del pedido solo se arma si Mercado Pago confirma que ese pago es de ese pedido.
  let url: string | null = null;
  let compra: React.ComponentProps<typeof MedirCompra> | null = null;
  if (aprobado) {
    const [pedido, config] = await Promise.all([
      prisma.zonaSurPedido.findUnique({ where: { id: resultado.pedidoId! }, include: { items: true } }),
      prisma.zonaSurConfig.findUnique({ where: { id: "singleton" } }),
    ]);
    if (pedido && pedido.canal === "ENVIOS" && config?.metaPixelId) {
      compra = {
        pixelId: config.metaPixelId,
        pedidoId: pedido.id,
        total: Number(pedido.total),
        productos: pedido.items.map((i) => ({ id: idDeNombre(i.nombre), cantidad: i.cantidad, precio: Number(i.precioUnitario) })),
      };
    }
    const numero = config?.whatsappContacto.replace(/\D/g, "");
    if (pedido && numero) {
      const plata = (n: number) => `$${n.toLocaleString("es-AR")}`;
      const forma =
        pedido.metodoEntrega === "FLEX"
          ? "Flex a domicilio"
          : pedido.andreaniModalidad === "SUCURSAL"
            ? "Andreani a sucursal"
            : "Andreani a domicilio";
      const mensaje = [
        `👋 Hola Fran! Soy ${pedido.clienteNombre}, hice un pedido:`,
        "",
        ...pedido.items.map((i) => `🥜 ${i.cantidad} × ${i.nombre} (${plata(Number(i.subtotal))})`),
        "",
        `📦 Envío: ${forma} con envío protegido (${plata(Number(pedido.costoEnvio))})`,
        `📍 Dirección: ${[pedido.envioCalle, pedido.envioNumero].filter(Boolean).join(" ")}`,
        pedido.envioPiso ? `🏢 Piso/Depto: ${pedido.envioPiso}` : null,
        `🏙️ Localidad: ${[pedido.envioCiudad, pedido.envioProvincia].filter(Boolean).join(", ")}`,
        `📮 Código postal: ${pedido.envioCp}`,
        pedido.envioIndicaciones ? `📝 Indicaciones: ${pedido.envioIndicaciones}` : null,
        pedido.clienteDni ? `🪪 DNI: ${pedido.clienteDni}` : null,
        "",
        Number(pedido.descuento) > 0 ? `🏷️ Descuento: -${plata(Number(pedido.descuento))}` : null,
        `💳 Pagado por Mercado Pago: ${plata(Number(pedido.total))}`,
        `📱 Teléfono: ${pedido.clienteTelefono}`,
        `✉️ Mail: ${pedido.clienteEmail}`,
      ]
        .filter((l) => l !== null)
        .join("\n");
      url = `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje)}`;
    }
  }

  const enProceso = resultado.estado === "pending";

  return (
    <div className="gia-zona-sur">
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-3xl font-semibold">
          {aprobado ? "¡Pago aprobado!" : enProceso ? "Tu pago está en proceso" : "No se completó el pago"}
        </h1>
        <p className="text-[var(--muted-foreground)]">
          {aprobado
            ? "Recibimos tu pedido. Mandanos el detalle por WhatsApp."
            : enProceso
              ? "Mercado Pago todavía lo está revisando. Cuando se apruebe, preparamos tu pedido."
              : "No se te cobró este pedido. Podés volver a intentarlo."}
        </p>
        {compra && <MedirCompra {...compra} />}
        {url && <IrAWhatsapp url={url} espera={compra ? 1500 : 0} />}
        {!aprobado && !enProceso && (
          <a href="/envios" className="underline">
            Volver a la página de pedidos
          </a>
        )}
      </div>
    </div>
  );
}
