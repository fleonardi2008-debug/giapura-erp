"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { put } from "@vercel/blob";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";
import { after } from "next/server";
import { ZonaSurEstado, ZonaSurMetodoEntrega, ZonaSurMetodoPago } from "@/generated/prisma/client";
import { mailPedidosEnviados } from "@/lib/mails-pedido";
import { parsearDiasColegio } from "@/lib/zona-sur-colegio";
import { estimarEnvioAndreaniCercano, numeroDeCodigoPostal, parsearTarifasAndreani } from "@/lib/zona-sur-andreani";
import { descuentoEfectivo } from "@/lib/zona-sur-precios";
import { leerStockZonaSur } from "@/lib/zona-sur-stock";
import { distanciaKm } from "@/lib/zona-sur-geo";

async function requireOwner() {
  const session = await getSession();
  if (!session) throw new Error("No autenticado");
  if (session.user.role !== "OWNER") throw new Error("No autorizado");
  return session;
}

// ---------- Config (zona en el mapa, precio, transferencia, puntos) ----------

const configSchema = z.object({
  zonaNombre: z.string().min(1, "Requerido"),
  zonaCentroLat: z.coerce.number(),
  zonaCentroLng: z.coerce.number(),
  zonaRadioKm: z.coerce.number().positive("Tiene que ser mayor a 0"),
  zonaPrecio: z.coerce.number().min(0, "No puede ser negativo"),
  cbuAlias: z.string().optional(),
  titularCuenta: z.string().optional(),
  puntoQuilmesTexto: z.string().optional(),
  puntoBernalTexto: z.string().optional(),
  colegioNombre: z.string().optional(),
  colegioDias: z.string().optional(),
  whatsappContacto: z.string().optional(),
  ventanaTexto: z.string().max(300, "El texto de confirmación es demasiado largo (máximo 300 caracteres)").optional(),
  andreaniTexto: z.string().optional(),
  andreaniTarifas: z.string().optional(),
  descuentoEfectivo: z.coerce.number().int("Tiene que ser un número entero").min(0, "No puede ser negativo").max(50, "El descuento en efectivo no puede pasar del 50%"),
});

export async function guardarZonaSurConfig(formData: FormData) {
  // (los interruptores sin tildar no viajan en el formulario: ausente = apagado)
  await requireOwner();

  const parsed = configSchema.safeParse({
    zonaNombre: formData.get("zonaNombre"),
    zonaCentroLat: formData.get("zonaCentroLat"),
    zonaCentroLng: formData.get("zonaCentroLng"),
    zonaRadioKm: formData.get("zonaRadioKm"),
    zonaPrecio: formData.get("zonaPrecio"),
    cbuAlias: formData.get("cbuAlias") ?? "",
    titularCuenta: formData.get("titularCuenta") ?? "",
    puntoQuilmesTexto: formData.get("puntoQuilmesTexto") ?? "",
    puntoBernalTexto: formData.get("puntoBernalTexto") ?? "",
    colegioNombre: formData.get("colegioNombre") ?? "",
    colegioDias: formData.get("colegioDias") ?? "",
    whatsappContacto: formData.get("whatsappContacto") ?? "",
    ventanaTexto: formData.get("ventanaTexto") ?? "",
    andreaniTexto: formData.get("andreaniTexto") ?? "",
    andreaniTarifas: formData.get("andreaniTarifas") ?? "",
    descuentoEfectivo: formData.get("descuentoEfectivo") || 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  // Precios de Zona Sur por producto: campos "precio_<id del producto>". Vacío = usar el precio online.
  const preciosZonaSur: { id: string; precio: number | null }[] = [];
  for (const [clave, valor] of formData.entries()) {
    if (!clave.startsWith("precio_") || typeof valor !== "string") continue;
    const id = clave.slice("precio_".length);
    const texto = valor.trim();
    if (!texto) {
      preciosZonaSur.push({ id, precio: null });
      continue;
    }
    const numero = Number(texto.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(numero) || numero <= 0) {
      return { error: `El precio "${texto}" no es válido. Escribí solo el número (ej: 6670).` };
    }
    preciosZonaSur.push({ id, precio: numero });
  }

  // Stock de cada frasco para entrega propia: campos "stock_<id>". Vacío = sin límite (sin barra).
  const stocksZonaSur: { id: string; stock: number | null }[] = [];
  for (const [clave, valor] of formData.entries()) {
    if (!clave.startsWith("stock_") || typeof valor !== "string") continue;
    const id = clave.slice("stock_".length);
    const texto = valor.trim();
    if (!texto) {
      stocksZonaSur.push({ id, stock: null });
      continue;
    }
    const numero = Number(texto);
    if (!Number.isInteger(numero) || numero < 0) {
      return { error: `El stock "${texto}" no es válido. Escribí un número entero (ej: 236).` };
    }
    stocksZonaSur.push({ id, stock: numero });
  }

  // Si una línea de la tabla de precios está mal escrita, se avisa cuál en vez de guardarla rota.
  const { errores } = parsearTarifasAndreani(parsed.data.andreaniTarifas);
  if (errores.length > 0) {
    const e = errores[0];
    return {
      error: `La línea ${e.linea} de la tabla de Andreani no se entiende: "${e.texto}". Formato: 1000-1999 = 7701 / 10158 (sucursal / domicilio) o 1878 = 7701 / 10158`,
    };
  }

  const data = {
    ...parsed.data,
    colegioDias: parsearDiasColegio(parsed.data.colegioDias).join("\n"),
    whatsappContacto: (parsed.data.whatsappContacto ?? "").replace(/\D/g, ""),
    andreaniActivo: formData.get("andreaniActivo") === "on",
    frascosSueltos: formData.get("frascosSueltos") === "on",
  };

  // Config y precios se guardan juntos: o entra todo o no entra nada.
  await prisma.$transaction([
    prisma.zonaSurConfig.upsert({
      where: { id: "singleton" },
      create: { id: "singleton", ...data },
      update: data,
    }),
    ...preciosZonaSur.map(({ id, precio }) =>
      prisma.sku.updateMany({ where: { id }, data: { precioZonaSur: precio } })
    ),
    ...stocksZonaSur.map(({ id, stock }) =>
      prisma.sku.updateMany({ where: { id }, data: { stockZonaSur: stock } })
    ),
  ]);

  revalidatePath("/pedidos-zona-sur/config");
  revalidatePath("/pedidos-zona-sur/colegio");
  revalidatePath("/zona-sur");
  return { success: true };
}

// ---------- Pedidos ----------

export async function actualizarEstadoZonaSurPedido(pedidoId: string, estado: ZonaSurEstado) {
  await requireOwner();

  await prisma.zonaSurPedido.update({
    where: { id: pedidoId },
    data: { estado },
  });
  // Al pasar a Preparado, el cliente recibe el mail de "pedido enviado" (solo los de /envios, una vez).
  if (estado === "PREPARADO") after(() => mailPedidosEnviados([pedidoId]));

  revalidatePath("/pedidos-zona-sur");
  revalidatePath("/pedidos-envios");
  return { success: true };
}

const estadosMasivosSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, "No hay pedidos seleccionados").max(500),
  estado: z.nativeEnum(ZonaSurEstado),
});

/** Cambia el estado de varios pedidos de una vez (casillas de la lista de Pedidos Zona Sur). */
export async function actualizarEstadoZonaSurPedidos(ids: string[], estado: ZonaSurEstado) {
  await requireOwner();

  const parsed = estadosMasivosSchema.safeParse({ ids, estado });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const resultado = await prisma.zonaSurPedido.updateMany({
    where: { id: { in: parsed.data.ids } },
    data: { estado: parsed.data.estado },
  });
  if (parsed.data.estado === "PREPARADO") after(() => mailPedidosEnviados(parsed.data.ids));

  revalidatePath("/pedidos-zona-sur");
  revalidatePath("/pedidos-envios");
  revalidatePath("/etiquetas");
  return { success: true, cantidad: resultado.count };
}

/**
 * Guarda el link de Andreani de un pedido. Cada link es de un solo uso (después aparece como
 * "no disponible"), así que se genera uno por pedido. Vacío = quitar el link.
 */
export async function guardarAndreaniLink(pedidoId: string, link: string) {
  await requireOwner();

  const limpio = link.trim();
  if (limpio && !(/^https?:\/\//i.test(limpio) && z.string().url().safeParse(limpio).success)) {
    return { error: "Eso no parece un link. Pegá el link completo que te dio Andreani." };
  }

  const pedido = await prisma.zonaSurPedido.findUnique({ where: { id: pedidoId }, select: { metodoEntrega: true } });
  if (!pedido) return { error: "No encontré el pedido" };
  if (pedido.metodoEntrega !== "ANDREANI") return { error: "Este pedido no es de Andreani" };

  await prisma.zonaSurPedido.update({
    where: { id: pedidoId },
    data: { andreaniLink: limpio || null },
  });

  revalidatePath("/pedidos-zona-sur/andreani");
  return { success: true };
}

// ---------- Pedido publico (sin login, lo llama el formulario del cliente) ----------

const itemSchema = z.object({
  skuId: z.string().min(1),
  cantidad: z.coerce.number().int().positive(),
});

const pedidoPublicoSchema = z.object({
  clienteNombre: z.string().min(1, "Falta el nombre"),
  clienteEmail: z.string().email("El mail no parece válido"),
  clienteTelefono: z.string().min(6, "Falta el teléfono"),
  metodoEntrega: z.nativeEnum(ZonaSurMetodoEntrega),
  direccion: z.string().optional(),
  colegioDia: z.string().optional(),
  metodoPago: z.nativeEnum(ZonaSurMetodoPago),
  pagaCon: z.coerce.number().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  clienteDni: z.string().optional(),
  andreaniModalidad: z.enum(["DOMICILIO", "SUCURSAL"]).optional(),
  envioCalle: z.string().optional(),
  envioNumero: z.string().optional(),
  envioPiso: z.string().optional(),
  canal: z.enum(["ZONA_SUR", "ECOYPF"]).default("ZONA_SUR"),
  envioIndicaciones: z.string().optional(),
  ventanaConfirmada: z.string().optional(),
  envioCp: z.string().optional(),
  envioCiudad: z.string().optional(),
  envioProvincia: z.string().optional(),
  items: z.string().transform((v, ctx) => {
    try {
      const parsed = JSON.parse(v);
      return z.array(itemSchema).min(1, "Elegí al menos un producto").parse(parsed);
    } catch {
      ctx.addIssue({ code: "custom", message: "Pedido inválido" });
      return z.NEVER;
    }
  }),
});

export async function crearZonaSurPedido(formData: FormData) {
  const parsed = pedidoPublicoSchema.safeParse({
    clienteNombre: formData.get("clienteNombre"),
    clienteEmail: formData.get("clienteEmail"),
    clienteTelefono: formData.get("clienteTelefono"),
    metodoEntrega: formData.get("metodoEntrega"),
    direccion: formData.get("direccion") ?? "",
    colegioDia: formData.get("colegioDia") ?? "",
    metodoPago: formData.get("metodoPago"),
    pagaCon: formData.get("pagaCon") || undefined,
    lat: formData.get("lat") || undefined,
    lng: formData.get("lng") || undefined,
    clienteDni: formData.get("clienteDni") ?? "",
    andreaniModalidad: formData.get("andreaniModalidad") || undefined,
    envioCalle: formData.get("envioCalle") ?? "",
    envioNumero: formData.get("envioNumero") ?? "",
    envioPiso: formData.get("envioPiso") ?? "",
    canal: formData.get("canal") || "ZONA_SUR",
    envioIndicaciones: formData.get("envioIndicaciones") ?? "",
    ventanaConfirmada: formData.get("ventanaConfirmada") ?? "",
    envioCp: formData.get("envioCp") ?? "",
    envioCiudad: formData.get("envioCiudad") ?? "",
    envioProvincia: formData.get("envioProvincia") ?? "",
    items: formData.get("items"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }
  const data = parsed.data;

  if (data.metodoEntrega === "ENVIO_ZONA" && !data.direccion?.trim()) {
    return { error: "Falta la dirección de envío" };
  }
  if ((data.envioPiso?.length ?? 0) > 100 || (data.envioIndicaciones?.length ?? 0) > 500) {
    return { error: "El piso/departamento o las indicaciones son demasiado largos" };
  }

  // El efectivo no se puede cobrar a distancia: con Andreani solo se paga por transferencia.
  // (La dirección y el pago del envío los completa el cliente en el link de Andreani.)
  if (data.metodoEntrega === "ANDREANI" && data.metodoPago === "EFECTIVO") {
    return { error: "Con envío por Andreani solo se puede pagar por transferencia" };
  }

  // Andreani: se piden los mismos datos que RedChat para cargar el envío (DNI, domicilio o sucursal).
  let datosAndreani: {
    clienteDni: string;
    andreaniModalidad: "DOMICILIO" | "SUCURSAL";
    envioCalle: string | null;
    envioNumero: string | null;
    envioPiso: string | null;
    envioCp: string;
    envioCiudad: string | null;
    envioProvincia: string | null;
    direccion: string;
  } | null = null;
  if (data.metodoEntrega === "ANDREANI") {
    const dni = (data.clienteDni ?? "").replace(/[.\s-]/g, "");
    if (!/^\d{7,9}$/.test(dni)) return { error: "Falta el DNI (solo números, sin puntos)" };
    if (!data.andreaniModalidad) return { error: "Elegí si querés el envío a domicilio o a una sucursal de Andreani" };
    const cp = numeroDeCodigoPostal(data.envioCp ?? "");
    if (cp === null) return { error: "Escribí tu código postal (los 4 números)" };
    const calle = (data.envioCalle ?? "").trim();
    if (data.andreaniModalidad === "DOMICILIO" && !calle) return { error: "Falta la calle de tu dirección" };
    const limpio = (v?: string) => v?.trim() || null;
    const esDomicilio = data.andreaniModalidad === "DOMICILIO";
    const partes = [
      [calle, limpio(data.envioNumero)].filter(Boolean).join(" "),
      limpio(data.envioPiso),
      limpio(data.envioCiudad),
      limpio(data.envioProvincia),
    ].filter(Boolean);
    datosAndreani = {
      clienteDni: dni,
      andreaniModalidad: data.andreaniModalidad,
      envioCalle: esDomicilio ? calle : null,
      envioNumero: esDomicilio ? limpio(data.envioNumero) : null,
      envioPiso: esDomicilio ? limpio(data.envioPiso) : null,
      envioCp: String(cp),
      envioCiudad: esDomicilio ? limpio(data.envioCiudad) : null,
      envioProvincia: esDomicilio ? limpio(data.envioProvincia) : null,
      direccion: esDomicilio ? `${partes.join(", ")} (CP ${cp})` : `A sucursal de Andreani — CP ${cp}`,
    };
  }

  const comprobante = formData.get("comprobante");
  if (data.metodoPago === "TRANSFERENCIA" && !(comprobante instanceof File && comprobante.size > 0)) {
    return { error: "Falta subir el comprobante de la transferencia" };
  }

  const config = await prisma.zonaSurConfig.upsert({
    where: { id: "singleton" },
    create: { id: "singleton" },
    update: {},
  });

  // Página Desafío Eco YPF: misma forma de pedir, pero solo envío a domicilio (radio y precio propios) o Andreani,
  // con los precios del IMPA, sin descuento por efectivo y sin límite de stock.
  const eco = data.canal === "ECOYPF";
  const radioKm = eco ? config.ecoRadioKm : config.zonaRadioKm;
  const precioEnvio = Number(eco ? config.ecoPrecioEnvio : config.zonaPrecio);
  if (eco && data.metodoEntrega !== "ENVIO_ZONA" && data.metodoEntrega !== "ANDREANI") {
    return { error: "Elegí envío a domicilio o envío por Andreani." };
  }

  // Envío a domicilio: el navegador ubica la dirección y manda las coordenadas; acá se vuelve a comprobar
  // que caigan dentro del círculo de la zona (el mapa que ve el cliente).
  if (data.metodoEntrega === "ENVIO_ZONA") {
    if (!eco && config.ventanaTexto.trim() && data.ventanaConfirmada !== "1") {
      return { error: "Tildá la casilla de confirmación del domicilio para poder pedir" };
    }
    if (data.lat == null || data.lng == null || !Number.isFinite(data.lat) || !Number.isFinite(data.lng)) {
      return { error: "No pudimos verificar tu dirección. Revisala y probá de nuevo." };
    }
    const km = distanciaKm({ lat: config.zonaCentroLat, lng: config.zonaCentroLng }, { lat: data.lat, lng: data.lng });
    if (km > radioKm) {
      const zona = precioEnvio > 0 ? "zona de envío a domicilio" : "zona de envío gratis";
      return {
        error: `Tu dirección queda fuera de la ${zona}.${config.andreaniActivo ? " Elegí envío por Andreani." : ""}`,
      };
    }
  }

  if (data.metodoEntrega === "ANDREANI" && !config.andreaniActivo) {
    return { error: "Por ahora no hacemos envíos por Andreani. Probá con otra forma de entrega." };
  }

  // Los retiros en puntos de encuentro (Quilmes y Bernal) y en el colegio ya no se ofrecen.
  if (data.metodoEntrega === "PUNTO_QUILMES" || data.metodoEntrega === "PUNTO_BERNAL" || data.metodoEntrega === "COLEGIO") {
    return { error: "Ya no hacemos retiros en puntos de encuentro ni en el colegio. Elegí otra forma de entrega." };
  }
  // Retiro por la casa del dueño: se coordina por WhatsApp (la dirección sale de la configuración de la ruta).
  let puntoElegido: string | null =
    data.metodoEntrega === "RETIRO_CASA" ? `Retiro por mi casa — ${config.rutaInicio} (a coordinar por WhatsApp)` : null;

  // El colegio ya no se ofrece: los pedidos nuevos nunca llevan día de colegio.
  const colegioDia: string | null = null;

  // El precio de cada producto se busca en el servidor (nunca se confia en lo
  // que mande el navegador), para que no se pueda pedir con precio distinto.
  const skus = await prisma.sku.findMany({
    where: { id: { in: data.items.map((i) => i.skuId) }, activo: true },
  });
  const itemsParaCrear = [];
  for (const item of data.items) {
    const sku = skus.find((s) => s.id === item.skuId);
    // Zona Sur y Eco YPF usan los precios del IMPA (se cargan en Pedidos IMPA → Precios, días y stock).
    const precioBase = sku?.precioImpa;
    // Los frascos sueltos solo se pueden pedir si están habilitados en la configuración (en Eco YPF siempre).
    if (!sku || !precioBase || (sku.nivel !== "PACK" && !eco && !config.frascosSueltos)) {
      return { error: "Uno de los productos elegidos ya no está disponible. Recargá la página y volvé a armar tu pedido." };
    }
    const precioUnitario = Number(precioBase);
    itemsParaCrear.push({
      skuId: sku.id,
      nombre: sku.nombre,
      cantidad: item.cantidad,
      precioUnitario,
      subtotal: precioUnitario * item.cantidad,
    });
  }

  // Las cajas de Andreani son de a dos: por ese medio solo se piden packs.
  if (data.metodoEntrega === "ANDREANI" && skus.some((s) => s.nivel !== "PACK")) {
    return { error: "Para envíos por Andreani solo se pueden pedir packs (las cajas son de a dos)" };
  }

  // Stock de lo que reparte Fran: todo menos Andreani (sale de fábrica, sin límite). Eco YPF no tiene límite.
  if (data.metodoEntrega !== "ANDREANI" && !eco) {
    const { stock, consumo } = await leerStockZonaSur();
    const necesario: Record<string, number> = {};
    for (const item of data.items) {
      for (const [frascoId, n] of Object.entries(consumo[item.skuId] ?? {})) {
        necesario[frascoId] = (necesario[frascoId] ?? 0) + n * item.cantidad;
      }
    }
    for (const f of stock) {
      const quedan = Math.max(0, f.total - f.usado);
      if ((necesario[f.id] ?? 0) > quedan) {
        return {
          error: `No nos queda stock de ${f.nombre} para entregar en la zona (quedan ${quedan}).${config.andreaniActivo ? " Por Andreani sí podés pedirlo." : ""}`,
        };
      }
    }
  }

  const totalProductos = itemsParaCrear.reduce((acc, i) => acc + i.subtotal, 0);
  // El descuento por pagar en efectivo es sobre los productos (no sobre el envío).
  const descuento = data.metodoPago === "EFECTIVO" && !eco ? descuentoEfectivo(totalProductos, config.descuentoEfectivo) : 0;
  let total = totalProductos - descuento;
  if (data.metodoEntrega === "ENVIO_ZONA") total += precioEnvio;

  // Envío por Andreani: se cobra junto con los productos. El precio sale de la tabla de tarifas
  // (nunca de lo que mande el navegador). Sin tarifa para ese código postal, queda "a confirmar".
  let costoEnvio = 0;
  let envioAConfirmar = false;
  if (datosAndreani) {
    const cotizado = estimarEnvioAndreaniCercano(
      parsearTarifasAndreani(config.andreaniTarifas).tarifas,
      datosAndreani.envioCp,
      datosAndreani.andreaniModalidad
    );
    costoEnvio = cotizado?.precio ?? 0;
    envioAConfirmar = !cotizado;
    total += costoEnvio;
  }

  if (data.metodoPago === "EFECTIVO" && (!data.pagaCon || data.pagaCon < total)) {
    return { error: "Falta indicar con cuánto pagás (tiene que ser al menos el total)" };
  }

  let comprobanteUrl: string | null = null;
  if (comprobante instanceof File && comprobante.size > 0) {
    try {
      // El almacén es privado: se guarda la ruta del archivo y se lo ve desde /api/comprobante (solo dueño).
      const subido = await put(`zona-sur/comprobantes/${Date.now()}.jpg`, comprobante, {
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

  await prisma.zonaSurPedido.create({
    data: {
      clienteNombre: data.clienteNombre,
      clienteEmail: data.clienteEmail,
      clienteTelefono: data.clienteTelefono,
      metodoEntrega: data.metodoEntrega,
      canal: data.canal,
      direccion: data.metodoEntrega === "ENVIO_ZONA" ? data.direccion : (datosAndreani?.direccion ?? null),
      ...(data.metodoEntrega === "ENVIO_ZONA" && data.lat != null && data.lng != null
        ? {
            envioLat: data.lat,
            envioLng: data.lng,
            envioPiso: data.envioPiso?.trim() || null,
            envioIndicaciones: data.envioIndicaciones?.trim() || null,
          }
        : {}),
      ...(datosAndreani
        ? {
            clienteDni: datosAndreani.clienteDni,
            andreaniModalidad: datosAndreani.andreaniModalidad,
            envioCalle: datosAndreani.envioCalle,
            envioNumero: datosAndreani.envioNumero,
            envioPiso: datosAndreani.envioPiso,
            envioCp: datosAndreani.envioCp,
            envioCiudad: datosAndreani.envioCiudad,
            envioProvincia: datosAndreani.envioProvincia,
          }
        : {}),
      puntoElegido,
      colegioDia,
      metodoPago: data.metodoPago,
      comprobanteUrl,
      pagaCon: data.metodoPago === "EFECTIVO" ? data.pagaCon : null,
      descuento,
      costoEnvio,
      envioAConfirmar,
      total,
      items: { create: itemsParaCrear },
    },
  });

  revalidatePath("/pedidos-zona-sur");
  revalidatePath("/pedidos-zona-sur/colegio");
  return { success: true };
}

/** Guarda (o borra, si queda vacía) la nota interna de un pedido. Solo la ve el dueño en el administrador. */
export async function guardarNotaZonaSurPedido(pedidoId: string, nota: string) {
  await requireOwner();
  const limpia = nota.trim();
  if (limpia.length > 1000) return { error: "La nota es demasiado larga (máximo 1000 caracteres)" };
  await prisma.zonaSurPedido.update({ where: { id: pedidoId }, data: { nota: limpia || null } });
  revalidatePath("/pedidos-zona-sur");
  return { success: true };
}

/**
 * Pasa un pedido a "Retiro por la casa" (lo coordina el dueño con el cliente; no existe en la página pública).
 * Si el pedido llevaba envío cobrado (Andreani o un envío con precio), se descuenta del total.
 */
export async function pasarPedidoARetiroCasa(pedidoId: string) {
  await requireOwner();
  const [pedido, config] = await Promise.all([
    prisma.zonaSurPedido.findUnique({ where: { id: pedidoId } }),
    prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
  ]);
  if (!pedido) return { error: "No encontré el pedido" };
  if (pedido.metodoEntrega === "RETIRO_CASA") return { error: "Ese pedido ya es retiro por la casa" };

  let total = Number(pedido.total) - Number(pedido.costoEnvio);
  if (pedido.metodoEntrega === "ENVIO_ZONA") total -= Number(config.zonaPrecio);

  await prisma.zonaSurPedido.update({
    where: { id: pedidoId },
    data: {
      metodoEntrega: "RETIRO_CASA",
      direccion: null,
      colegioDia: null,
      puntoElegido: "Retiro por la casa (lo coordinás vos con el cliente)",
      costoEnvio: 0,
      envioAConfirmar: false,
      total: Math.max(0, total),
    },
  });
  revalidatePath("/pedidos-zona-sur");
  revalidatePath("/pedidos-zona-sur/andreani");
  revalidatePath("/pedidos-zona-sur/colegio");
  return { success: true };
}

/** Guarda la ubicación de un pedido a domicilio (la calcula el navegador al armar la ruta). */
export async function guardarUbicacionPedido(pedidoId: string, lat: number, lng: number) {
  await requireOwner();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { error: "Ubicación inválida" };
  await prisma.zonaSurPedido.update({ where: { id: pedidoId }, data: { envioLat: lat, envioLng: lng } });
  return { success: true };
}

/** Guarda la salida, el lugar donde se buscan las cajas (primera parada) y, si hay, dónde termina el reparto. */
export async function guardarPuntosRuta(inicio: string, retiro: string, fin: string) {
  await requireOwner();
  const i = inicio.trim();
  const r = retiro.trim();
  const f = fin.trim();
  if (!i || !r) return { error: "Completá la salida y el lugar de retiro" };
  await prisma.zonaSurConfig.upsert({
    where: { id: "singleton" },
    create: { id: "singleton", rutaInicio: i, rutaRetiro: r, rutaFin: f },
    update: { rutaInicio: i, rutaRetiro: r, rutaFin: f },
  });
  return { success: true };
}

/**
 * Pasa un pedido de Andreani (a domicilio) a "Envío a domicilio" de la zona, por ejemplo cuando se agrandó la zona
 * y el domicilio ya queda adentro. Se descuenta el costo de Andreani del total (y se suma el precio de envío de la zona,
 * que es 0 si es gratis). La ubicación se calcula después, al armar la ruta de reparto.
 */
export async function pasarPedidoAEnvioDomicilio(pedidoId: string) {
  await requireOwner();
  const [pedido, config] = await Promise.all([
    prisma.zonaSurPedido.findUnique({ where: { id: pedidoId } }),
    prisma.zonaSurConfig.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} }),
  ]);
  if (!pedido) return { error: "No encontré el pedido" };
  if (pedido.metodoEntrega !== "ANDREANI") return { error: "Este pedido no es de Andreani" };
  if (pedido.andreaniModalidad !== "DOMICILIO" || !pedido.envioCalle) {
    return { error: "Este pedido no tiene un domicilio completo cargado (era a sucursal o es un pedido viejo)" };
  }

  const direccion = [
    [pedido.envioCalle, pedido.envioNumero].filter(Boolean).join(" "),
    pedido.envioPiso,
    pedido.envioCiudad,
    pedido.envioProvincia,
  ]
    .filter(Boolean)
    .join(", ");
  const total = Number(pedido.total) - Number(pedido.costoEnvio) + Number(config.zonaPrecio);

  await prisma.zonaSurPedido.update({
    where: { id: pedidoId },
    data: {
      metodoEntrega: "ENVIO_ZONA",
      direccion,
      envioLat: null,
      envioLng: null,
      puntoElegido: null,
      costoEnvio: 0,
      envioAConfirmar: false,
      total: Math.max(0, total),
    },
  });
  revalidatePath("/pedidos-zona-sur");
  revalidatePath("/pedidos-zona-sur/andreani");
  revalidatePath("/pedidos-zona-sur/ruta");
  return { success: true };
}
