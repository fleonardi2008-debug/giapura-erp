// Textos de las ofertas. Ingredientes y demás, tomados de la tienda original y de las etiquetas.
import type { Frascos } from "./ofertas";

const INGREDIENTES_MANI = "Maní tostado (100%).";
// Como figura en la etiqueta actual del frasco con cacao.
const INGREDIENTES_CACAO = "(84%) Maní, (16%) Chocolate 70% cacao, (0,28%) Café, (0,05%) Sal.";
export const AVISO_CACAO = "La pasta con cacao contiene cafeína. Evitar en niños/as.";

export const INFO_OFERTA: Record<Frascos, { titulo: string; flecha: string; descripcion: string; destacada?: boolean }> = {
  2: {
    titulo: "Llevate 2",
    flecha: "Elegí tus dos sabores",
    descripcion: "Dos frascos a elección: 100% maní, con cacao o uno de cada uno.",
  },
  4: {
    titulo: "Llevate 4, pagá 3",
    flecha: "Pagás 3, llevás 4",
    descripcion: "Cuatro frascos al precio de tres. Elegí cuántos con cacao, hasta 2.",
    destacada: true,
  },
  6: {
    titulo: "Llevate 6, pagá 4",
    flecha: "Pagás 4, llevás 6",
    descripcion: "Seis frascos al precio de cuatro. Elegí cuántos con cacao, hasta 3.",
  },
};

export function contenido(frascos: number, cacao: number): string[] {
  const mani = frascos - cacao;
  const linea = (n: number, sabor: string) => `${n} ${n === 1 ? "frasco" : "frascos"} de pasta de maní ${sabor} de 350 g.`;
  return [mani > 0 ? linea(mani, "100% maní") : null, cacao > 0 ? linea(cacao, "con cacao") : null].filter((l) => l !== null);
}

export function ingredientes(frascos: number, cacao: number): string[] {
  const lineas = [];
  if (frascos > cacao) lineas.push(`100% maní: ${INGREDIENTES_MANI}`);
  if (cacao > 0) lineas.push(`Con cacao: ${INGREDIENTES_CACAO}`);
  return lineas;
}

export const SIN_AGREGADOS = "Sin azúcar agregada, sin conservantes, libre de gluten.";
export const ALERGENOS = [
  "CONTIENE MANÍ.",
  "Puede contener: nuez pecán, sésamo, avellanas, almendras, pistachos y castañas de cajú.",
];
export const CONSERVACION =
  "Guardala en un lugar fresco y seco, sin necesidad de heladera. Dura 12 meses desde su elaboración; la fecha está en la etiqueta. Si ves un poco de aceite arriba es normal: mezclá con una cuchara antes de usar.";
export const ENVIOS =
  "Enviamos con Andreani a todo el país, a domicilio o a sucursal, y con Flex en CABA y AMBA. El envío es gratis en compras desde $60.000. El precio y el plazo se ven antes de pagar.";
export const GARANTIA =
  "Es muy poco común, pero si tu pedido llega roto o dañado, mandanos una foto por WhatsApp apenas lo recibís y elegís: reembolso o reenvío del producto. Si llega roto un solo frasco, te damos el precio con descuento para que vuelvas a comprarlo, o te devolvemos el dinero de lo dañado.";
