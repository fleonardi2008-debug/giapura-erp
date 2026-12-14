import type { Variante } from "@/lib/ofertas";

/** Una oferta con sus sabores elegidos, y la foto con la que se muestra. */
export type Pack = Variante & {
  imagenUrl: string | null;
  imagenPosicion: string;
  imagenZoom: number;
};
