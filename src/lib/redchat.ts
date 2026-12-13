// Archivo de órdenes para "Importar órdenes" de RedChat, con el formato de exportación de Shopify.

export type PedidoRedchat = {
  id: string;
  createdAt: Date;
  clienteNombre: string;
  clienteEmail: string;
  clienteTelefono: string;
  clienteDni: string | null;
  metodoEntrega: string;
  andreaniModalidad: string | null;
  envioCalle: string | null;
  envioNumero: string | null;
  envioPiso: string | null;
  envioCiudad: string | null;
  envioCp: string | null;
  envioProvincia: string | null;
  envioIndicaciones: string | null;
  puntoElegido: string | null;
  costoEnvio: unknown;
  total: unknown;
  items: { nombre: string; cantidad: number; precioUnitario: unknown }[];
};

const PROVINCIAS: Record<string, string> = {
  "buenos aires": "B", "provincia de buenos aires": "B", "bs as": "B", gba: "B",
  caba: "C", "capital federal": "C", "ciudad de buenos aires": "C", "ciudad autonoma de buenos aires": "C",
  catamarca: "K", chaco: "H", chubut: "U", cordoba: "X", corrientes: "W", "entre rios": "E", formosa: "P",
  jujuy: "Y", "la pampa": "L", "la rioja": "F", mendoza: "M", misiones: "N", neuquen: "Q", "rio negro": "R",
  salta: "A", "san juan": "J", "san luis": "D", "santa cruz": "Z", "santa fe": "S", "santiago del estero": "G",
  "tierra del fuego": "V", tucuman: "T",
};

function provincia(texto: string | null, cp: string | null): string {
  const limpio = (texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\./g, "").trim().toLowerCase();
  if (PROVINCIAS[limpio]) return PROVINCIAS[limpio];
  const numero = Number(cp);
  if (!limpio && numero >= 1000 && numero < 1500) return "C";
  return texto?.trim() ?? "";
}

/** +549 y los 10 dígitos; si no se puede deducir, los dígitos tal cual. */
export function telefonoInternacional(texto: string): string {
  const digitos = texto.replace(/\D/g, "");
  const nacional = digitos.replace(/^54/, "").replace(/^9(?=\d{10}$)/, "").replace(/^0/, "");
  return nacional.length === 10 ? `+549${nacional}` : digitos;
}

const COLUMNAS = [
  "Name", "Email", "Financial Status", "Paid at", "Fulfillment Status", "Currency", "Subtotal", "Shipping", "Taxes",
  "Total", "Shipping Method", "Created at", "Lineitem quantity", "Lineitem name", "Lineitem price", "Lineitem sku",
  "Billing Name", "Billing Street", "Billing Address1", "Billing Address2", "Billing Company", "Billing City",
  "Billing Zip", "Billing Province", "Billing Country", "Billing Phone", "Shipping Name", "Shipping Street",
  "Shipping Address1", "Shipping Address2", "Shipping Company", "Shipping City", "Shipping Zip", "Shipping Province",
  "Shipping Country", "Shipping Phone", "Notes", "Payment Method", "Phone", "Id", "Carrier", "Shipping Carrier", "Sucursal",
];

function celda(valor: string): string {
  // Lo que escribe el cliente no debe poder ejecutarse como fórmula si el archivo se abre en Excel.
  const seguro = /^[=@\t\r]/.test(valor) ? `'${valor}` : valor;
  return /[",\r\n]/.test(seguro) ? `"${seguro.replaceAll('"', '""')}"` : seguro;
}

export function csvRedchat(pedidos: PedidoRedchat[]): string {
  const filas = pedidos.flatMap((p) => {
    const numero = `#GIA-${p.id.slice(-6).toUpperCase()}`;
    const fecha = p.createdAt.toISOString().replace("T", " ").replace(/\.\d+Z$/, " +0000");
    const flex = p.metodoEntrega === "FLEX";
    // RedChat solo reconoce el carrier escrito exactamente así, en minúsculas.
    const carrier = flex ? "envialo_flex" : "andreani";
    const telefono = telefonoInternacional(p.clienteTelefono);
    const calle = [p.envioCalle, p.envioNumero].filter(Boolean).join(" ");
    const direccion: Record<string, string> = {
      Name: p.clienteNombre,
      Street: calle,
      Address1: calle,
      // En retiro por sucursal va ahí la elegida, así se ve en el detalle de la orden en RedChat.
      Address2: p.puntoElegido ?? p.envioPiso ?? "",
      Company: p.clienteDni ?? "",
      City: p.envioCiudad ?? "",
      Zip: p.envioCp ?? "",
      Province: provincia(p.envioProvincia, p.envioCp),
      Country: "AR",
      Phone: telefono,
    };
    const pedido: Record<string, string> = {
      Name: numero,
      Email: p.clienteEmail,
      "Financial Status": "paid",
      "Paid at": fecha,
      "Fulfillment Status": "unfulfilled",
      Currency: "ARS",
      Subtotal: String(Number(p.total) - Number(p.costoEnvio)),
      Shipping: String(Number(p.costoEnvio)),
      Taxes: "0",
      Total: String(Number(p.total)),
      "Shipping Method": flex ? "Flex a domicilio" : p.andreaniModalidad === "SUCURSAL" ? "Andreani a sucursal" : "Andreani a domicilio",
      "Created at": fecha,
      Notes: [p.puntoElegido, p.clienteDni && `DNI: ${p.clienteDni}`, p.envioIndicaciones].filter(Boolean).join(" - "),
      "Payment Method": "Mercado Pago",
      Phone: telefono,
      Id: p.id,
      Carrier: carrier,
      "Shipping Carrier": carrier,
      Sucursal: p.puntoElegido?.replace("Sucursal Andreani: ", "") ?? "",
    };
    for (const [clave, valor] of Object.entries(direccion)) {
      pedido[`Billing ${clave}`] = valor;
      pedido[`Shipping ${clave}`] = valor;
    }
    // Como en Shopify: una fila por producto; los datos del pedido van solo en la primera.
    return p.items.map((item, i) => ({
      ...(i === 0 ? pedido : { Name: numero, Email: p.clienteEmail }),
      "Lineitem quantity": String(item.cantidad),
      "Lineitem name": item.nombre,
      "Lineitem price": String(Number(item.precioUnitario)),
    }));
  });

  return [COLUMNAS, ...filas.map((f: Record<string, string>) => COLUMNAS.map((c) => f[c] ?? ""))]
    .map((fila) => fila.map(celda).join(","))
    .join("\r\n");
}
