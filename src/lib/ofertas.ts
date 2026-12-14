// Las ofertas de /envios: llevá 2, llevá 4 pagando 3 y llevá 6 pagando 4.
// Cada combinación de sabores es una opción del carrito, con id "o<frascos>-<frascos con cacao>".

export const FRASCOS = [2, 4, 6] as const;
export type Frascos = (typeof FRASCOS)[number];

/** Cuántos frascos con cacao puede llevar cada oferta. */
export const CACAO_POSIBLE: Record<Frascos, number[]> = { 2: [0, 1, 2], 4: [0, 1, 2], 6: [0, 1, 2, 3] };

export type PreciosOfertas = Record<Frascos, { precio: number; tachado: number | null }>;

export type Variante = {
  id: string;
  frascos: Frascos;
  cacao: number;
  nombre: string;
  precio: number;
  tachado: number | null;
  fotos: string[];
};

export const idVariante = (frascos: Frascos, cacao: number) => `o${frascos}-${cacao}`;

/** La que viene elegida: mitad y mitad. */
export const idPorDefecto = (frascos: Frascos) => idVariante(frascos, frascos === 2 ? 1 : frascos / 2);

export const sabores = (frascos: number, cacao: number) => `${frascos - cacao} maní + ${cacao} con cacao`;

export function variantes(precios: PreciosOfertas): Variante[] {
  return FRASCOS.flatMap((frascos) =>
    CACAO_POSIBLE[frascos].map((cacao) => ({
      id: idVariante(frascos, cacao),
      frascos,
      cacao,
      nombre: `Llevate ${frascos} (${sabores(frascos, cacao)})`,
      ...precios[frascos],
      fotos: fotos(frascos, cacao),
    }))
  );
}

/** El id de la oferta a partir del nombre guardado en el pedido (para avisarle a Meta siempre el mismo producto). */
export function idDeNombre(nombre: string): string {
  const m = nombre.match(/^Llevate (\d+) \(\d+ maní \+ (\d+) con cacao\)$/);
  return m ? `o${m[1]}-${m[2]}` : nombre;
}

type Config = Record<`enviosOferta${Frascos}${"Precio" | "Tachado"}`, unknown>;

export function preciosDeConfig(config: Config): PreciosOfertas {
  const de = (n: Frascos) => ({
    precio: Number(config[`enviosOferta${n}Precio`]),
    tachado: Number(config[`enviosOferta${n}Tachado`]) || null,
  });
  return { 2: de(2), 4: de(4), 6: de(6) };
}

/** Fotos de cada combinación (public/inicio/v2/packs; las principales tienen además una versión "-chica"). La primera es la principal; el resto, el carrusel de la ficha. */
export function fotos(frascos: Frascos, cacao: number): string[] {
  const principal = frascos === 2 ? ["2-mani", "2-mixto", "2-cacao"][cacao] : String(frascos);
  // Según los sabores elegidos: fotos de la de maní, de la de cacao, y las que sirven para todos.
  const extras = [
    ...(frascos > cacao ? ["mani-abierto", "mani-textura", "mani-etiqueta"] : []),
    ...(cacao > 0 ? ["cacao-abierto", "cacao-textura", "cacao-etiqueta"] : []),
    "tostadas",
    "bandera",
  ];
  return [principal, ...extras].map((n) => `/inicio/v2/packs/${n}.webp`);
}
