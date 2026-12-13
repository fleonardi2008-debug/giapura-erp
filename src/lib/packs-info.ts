// Textos de cada pack, tomados de la tienda original. El pack se reconoce por su nombre.

export type TipoPack = "mani" | "mixto" | "cacao";

export function tipoDePack(nombre: string): TipoPack {
  const n = nombre.toLowerCase();
  if (!n.includes("cacao")) return "mani";
  return n.includes("100%") ? "mixto" : "cacao";
}

const INGREDIENTES_MANI = "Maní tostado (100%).";
// Del archivo de etiqueta del frasco con cacao.
const INGREDIENTES_CACAO = "Maní (84%), chocolate 70% cacao (16%), café (0,28%), sal (0,05%).";

export const INFO_PACK: Record<
  TipoPack,
  { flecha: string; cartel?: string; descripcion: string; contiene: string[]; ingredientes: string[] }
> = {
  mani: {
    flecha: "Para los que aman lo simple",
    descripcion: "Dos frascos de pasta de maní 100% natural. Solo maní seleccionado, sin nada más.",
    contiene: ["2 frascos de pasta de maní 100% maní de 350 g cada uno."],
    ingredientes: [INGREDIENTES_MANI],
  },
  mixto: {
    flecha: "El balance perfecto",
    cartel: "Más elegido",
    descripcion: "Un frasco de pasta de maní 100% natural y uno con cacao. Los dos sabores de Giapura en un solo pack.",
    contiene: ["1 frasco de pasta de maní 100% maní de 350 g.", "1 frasco de pasta de maní con cacao de 350 g."],
    ingredientes: [`100% maní: ${INGREDIENTES_MANI}`, `Con cacao: ${INGREDIENTES_CACAO}`],
  },
  cacao: {
    flecha: "Para los amantes del chocolate",
    descripcion: "Dos frascos de pasta de maní con cacao. Cremosa, con el sabor del cacao y sin azúcar agregada.",
    contiene: ["2 frascos de pasta de maní con cacao de 350 g cada uno."],
    ingredientes: [INGREDIENTES_CACAO],
  },
};

export const SIN_AGREGADOS = "Sin azúcar agregada, sin conservantes, libre de gluten.";
export const ALERGENOS = [
  "CONTIENE MANÍ.",
  "Puede contener: nuez pecán, sésamo, avellanas, almendras, pistachos y castañas de cajú.",
];
export const CONSERVACION =
  "Guardala en un lugar fresco y seco, sin necesidad de heladera. Dura 12 meses desde su elaboración; la fecha está en la etiqueta. Si ves un poco de aceite arriba es normal: mezclá con una cuchara antes de usar.";
export const ENVIOS =
  "Enviamos con Andreani a todo el país, a domicilio o a sucursal, y con Flex en CABA y AMBA. El precio y el plazo se ven antes de pagar.";
export const GARANTIA =
  "Es muy poco común, pero si tu pedido llega roto o dañado escribinos apenas lo recibís (con una foto) por Instagram (@giapura.mani) o por WhatsApp y lo resolvemos sin costo: te lo reponemos.";
