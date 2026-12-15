"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/db";
import { porcentajeDeCodigo } from "@/lib/actions/codigos";
import { getSession } from "@/lib/session";
import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";
import { conDescuento, cpEnAmba, ENVIO_GRATIS_DESDE, lineasCpInvalidas, mismaPersona, normalizarCodigo } from "@/lib/envios";
import { crearCobro, mercadoPagoActivo } from "@/lib/mercadopago";
import { avisarCompraAMeta, datosParaMeta } from "@/lib/meta";
import { carritoComprado } from "@/lib/carrito";
import { mailPedidoConfirmado } from "@/lib/mails-pedido";
import sucursales from "@/lib/sucursales-andreani.json";
import { FRASCOS, preciosDeConfig, variantes } from "@/lib/ofertas";
import { textoSucursal, type Sucursal } from "@/lib/sucursales";

const itemsSchema = z
  .array(z.object({ skuId: z.string().min(1), cantidad: z.coerce.number().int().positive() }))
  .min(1, "Elegí al menos un pack");

const texto = (max: number) => z.string().trim().max(max, "Uno de los datos es demasiado largo").default("");

const pedidoSchema = z.object({
  clienteNombre: z.string().trim().min(1, "Falta el nombre").max(200),
  clienteEmail: z.string().email("El mail no parece válido"),
  clienteTelefono: z.string().trim().min(6, "Falta el teléfono").max(60),
  forma: z.enum(["FLEX", "DOMICILIO", "SUCURSAL"], { message: "Elegí cómo recibirlo" }),
  cp: z.string().trim(),
  calle: z.string().trim().min(2, "Falta la calle").max(200),
  numero: texto(20),
  piso: texto(100),
  ciudad: z.string().trim().min(2, "Falta la localidad").max(100),
  provincia: texto(100),
  indicaciones: texto(500),
  dni: texto(20),
});

/** Pedido público de la página de envíos (/envios): solo packs, por Flex o Andreani, pago por transferencia. */
export async function crearPedidoEnvios(formData: FormData) {
  const campo = (n: string) => formData.get(n) ?? "";
  const parsed = pedidoSchema.safeParse({
    clienteNombre: campo("clienteNombre"),
    clienteEmail: campo("clienteEmail"),
    clienteTelefono: campo("clienteTelefono"),
    forma: campo("forma"),
    cp: campo("cp"),
    calle: campo("calle"),
    numero: campo("numero"),
    piso: campo("piso"),
    ciudad: campo("ciudad"),
    provincia: campo("provincia"),
    indicaciones: campo("indicaciones"),
    dni: campo("dni"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  const d = parsed.data;

  let items: z.infer<typeof itemsSchema>;
  try {
    items = itemsSchema.parse(JSON.parse(String(campo("items"))));
  } catch {
    return { error: "Elegí al menos un pack" };
  }

  const cp = numeroDeCodigoPostal(d.cp);
  if (cp === null) return { error: "El código postal tiene que tener 4 números" };

  const config = await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  const flex = d.forma === "FLEX";
  if (flex && !cpEnAmba(d.cp, config.enviosCpAmba)) {
    return { error: "Flex es solo para CABA y AMBA. Elegí envío por Andreani." };
  }
  const dni = d.dni.replace(/\D/g, "");
  if (!flex && (dni.length < 7 || dni.length > 9)) return { error: "Andreani pide el DNI de quien recibe" };

  const sucursal =
    d.forma === "SUCURSAL" ? (sucursales as Sucursal[]).find((s) => String(s.id) === String(campo("sucursalId"))) : undefined;
  if (d.forma === "SUCURSAL" && !sucursal) return { error: "Elegí en qué sucursal lo retirás" };

  // Se cobra por Mercado Pago; la transferencia con comprobante queda solo como respaldo si no hay clave cargada.
  const tarjeta = mercadoPagoActivo();
  if (!tarjeta && campo("metodoPago") === "TARJETA") {
    return { error: "Por ahora no se puede pagar con Mercado Pago. Recargá la página." };
  }
  const comprobante = formData.get("comprobante");
  if (!tarjeta && !(comprobante instanceof File && comprobante.size > 0)) {
    return { error: "Falta subir el comprobante de la transferencia" };
  }

  // Precios siempre del servidor; solo las ofertas de la página.
  const disponibles = variantes(preciosDeConfig(config));
  const itemsParaCrear = [];
  for (const item of items) {
    const oferta = disponibles.find((o) => o.id === item.skuId);
    if (!oferta) {
      return { error: "Uno de los packs elegidos ya no está disponible. Recargá la página y volvé a armar tu pedido." };
    }
    itemsParaCrear.push({
      nombre: oferta.nombre,
      cantidad: item.cantidad,
      precioUnitario: oferta.precio,
      subtotal: oferta.precio * item.cantidad,
    });
  }

  const subtotal = itemsParaCrear.reduce((a, i) => a + i.subtotal, 0);
  const cupon = normalizarCodigo(String(campo("cupon")));
  const porcentaje = cupon ? await porcentajeDeCodigo(cupon) : 0;
  if (porcentaje === null) return { error: "Ese código de descuento no existe. Corregilo o borralo." };
  if (cupon && (await prisma.codigoDescuento.findUnique({ where: { codigo: cupon } }))?.unUsoPorPersona) {
    // Cuentan las compras hechas: las de Mercado Pago que quedaron sin pagar y las canceladas no gastan el código.
    const usos = await prisma.zonaSurPedido.findMany({
      where: { codigoDescuento: cupon, estado: { not: "CANCELADO" }, OR: [{ pagadoAt: { not: null } }, { metodoPago: { not: "TARJETA" } }] },
      select: { clienteEmail: true, clienteTelefono: true, clienteDni: true },
    });
    const comprador = { clienteEmail: d.clienteEmail, clienteTelefono: d.clienteTelefono, clienteDni: flex ? null : dni };
    if (usos.some((u) => mismaPersona(u, comprador))) {
      return { error: `El código ${cupon} es de un solo uso y ya lo usaste. Sacalo con la ✕ para seguir.` };
    }
  }
  const descuento = itemsParaCrear.reduce((a, i) => a + (i.precioUnitario - conDescuento(i.precioUnitario, porcentaje)) * i.cantidad, 0);
  const costoEnvio =
    subtotal >= ENVIO_GRATIS_DESDE
      ? 0
      : Number(
          d.forma === "FLEX"
            ? config.enviosFlexPrecio
            : d.forma === "DOMICILIO"
              ? config.enviosDomicilioPrecio
              : config.enviosSucursalPrecio
        );
  const total = subtotal - descuento + costoEnvio;

  let comprobanteUrl: string | null = null;
  if (!tarjeta && comprobante instanceof File) {
    try {
      // El almacén es privado: se guarda la ruta del archivo y se lo ve desde /api/comprobante (solo dueño).
      const subido = await put(`zona-sur/comprobantes/envios-${Date.now()}.jpg`, comprobante, {
        access: "private",
        addRandomSuffix: true,
        contentType: comprobante.type || "image/jpeg",
      });
      comprobanteUrl = subido.pathname;
    } catch (error) {
      console.error("No se pudo subir el comprobante", error);
      return { error: "No pudimos subir el comprobante. Probá con otra foto o con una captura de pantalla." };
    }
  }

  const calleYNumero = [d.calle, d.numero].filter(Boolean).join(" ");
  const direccion = flex
    ? [calleYNumero, d.ciudad, d.provincia].filter(Boolean).join(", ")
    : d.forma === "DOMICILIO"
      ? `${[calleYNumero, d.piso, d.ciudad, d.provincia].filter(Boolean).join(", ")} (CP ${cp})`
      : `${textoSucursal(sucursal!)} (vive en ${calleYNumero}, ${d.ciudad}, CP ${cp})`;

  const visitaId = z.uuid().safeParse(campo("visitaId")).data ?? null;
  const pedido = await prisma.zonaSurPedido.create({
    data: {
      clienteNombre: d.clienteNombre,
      clienteEmail: d.clienteEmail,
      clienteTelefono: d.clienteTelefono,
      canal: "ENVIOS",
      metodoEntrega: flex ? "FLEX" : "ANDREANI",
      andreaniModalidad: flex ? null : d.forma,
      clienteDni: flex ? null : dni,
      direccion,
      puntoElegido: sucursal ? textoSucursal(sucursal) : null,
      envioCalle: d.calle,
      envioNumero: d.numero || null,
      envioPiso: d.piso || null,
      envioIndicaciones: d.indicaciones || null,
      envioCp: String(cp),
      envioCiudad: d.ciudad,
      envioProvincia: d.provincia || null,
      metodoPago: tarjeta ? "TARJETA" : "TRANSFERENCIA",
      comprobanteUrl,
      descuento,
      codigoDescuento: cupon || null,
      visitaId,
      metaDatos: await datosParaMeta(),
      costoEnvio,
      envioAConfirmar: false,
      total,
      items: { create: itemsParaCrear },
    },
  });

  revalidatePath("/pedidos-envios");
  revalidatePath("/pedidos-zona-sur/andreani");
  if (!tarjeta) {
    after(() => avisarCompraAMeta(pedido.id));
    after(() => carritoComprado(d.clienteEmail));
    after(() => mailPedidoConfirmado(pedido.id));
    return { success: true, pedidoId: pedido.id };
  }

  try {
    const pagarEn = await crearCobro({
      id: pedido.id,
      email: d.clienteEmail,
      // A Mercado Pago van los precios ya con el descuento, para que la suma dé el total.
      items: itemsParaCrear.map((i) => ({ ...i, precioUnitario: conDescuento(i.precioUnitario, porcentaje) })),
      costoEnvio,
    });
    return { success: true, pagarEn };
  } catch (error) {
    console.error("No se pudo crear el cobro en Mercado Pago", error);
    // Sin cobro no hay pedido: se borra para que no quede cargado algo que nadie puede pagar.
    await prisma.zonaSurPedido.delete({ where: { id: pedido.id } });
    return { error: "No pudimos abrir el pago con Mercado Pago. Probá de nuevo en un momento." };
  }
}

/** Guarda precios de los packs, precios y plazos de envío y la zona de Flex. */
export async function guardarEnviosConfig(formData: FormData) {
  const session = await getSession();
  if (!session || session.user.role !== "OWNER") throw new Error("No autorizado");

  const numero = (t: string): number | null | "mal" => {
    const s = t.trim().replace(",", ".");
    if (!s) return null;
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : "mal";
  };

  const envio: Record<string, number> = {};
  for (const n of FRASCOS) {
    const precio = numero(String(formData.get(`enviosOferta${n}Precio`) ?? ""));
    const tachado = numero(String(formData.get(`enviosOferta${n}Tachado`) ?? ""));
    if (precio === null || precio === "mal" || precio === 0 || tachado === "mal") {
      return { error: "Completá el precio de las tres ofertas con números." };
    }
    if (tachado && tachado <= precio) {
      return { error: "El precio tachado tiene que ser mayor que el precio de venta (o dejalo vacío)." };
    }
    envio[`enviosOferta${n}Precio`] = precio;
    envio[`enviosOferta${n}Tachado`] = tachado ?? 0;
  }
  for (const clave of ["enviosFlexPrecio", "enviosDomicilioPrecio", "enviosSucursalPrecio"]) {
    const n = numero(String(formData.get(clave) ?? ""));
    if (n === null || n === "mal") return { error: "Completá los tres precios de envío con números." };
    envio[clave] = n;
  }
  for (const clave of ["enviosFlexTachado", "enviosDomicilioTachado", "enviosSucursalTachado"]) {
    const n = numero(String(formData.get(clave) ?? ""));
    if (n === "mal") return { error: "Un precio tachado del envío no es válido." };
    envio[clave] = n ?? 0;
  }
  const rangos = String(formData.get("enviosCpAmba") ?? "").trim();
  const malas = lineasCpInvalidas(rangos);
  if (malas.length > 0) return { error: `No entiendo esta línea de códigos postales: "${malas[0]}". Formato: 1000-1499 o 1878` };

  const datos = {
    ...envio,
    enviosCpAmba: rangos,
    enviosFlexPlazo: String(formData.get("enviosFlexPlazo") ?? "").trim().slice(0, 100),
    enviosAndreaniPlazo: String(formData.get("enviosAndreaniPlazo") ?? "").trim().slice(0, 100),
  };

  await prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton", ...datos }, update: datos });

  revalidatePath("/envios");
  revalidatePath("/pedidos-envios/config");
  return { success: true };
}
