// Las ofertas de /envios: llevá 2 (uno y uno), llevá 4 pagando 3 y llevá 6 pagando 4.
// Cada combinación de sabores es una opción del carrito, con id "o<frascos>-<frascos con cacao>".

export const FRASCOS = [2, 4, 6] as const;
export type Frascos = (typeof FRASCOS)[number];

/** Cuántos frascos con cacao puede llevar cada oferta. En la de 2 va uno de cada uno. */
export const CACAO_POSIBLE: Record<Frascos, number[]> = { 2: [1], 4: [0, 1, 2], 6: [0, 1, 2, 3] };

export type PreciosOfertas = Record<Frascos, { precio: number; tachado: number | null }>;

export type Variante = {
  id: string;
  frascos: Frascos;
  cacao: number;
  nombre: string;
  precio: number;
  tachado: number | null;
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
    }))
  );
}

type Config = Record<`enviosOferta${Frascos}${"Precio" | "Tachado"}`, unknown>;

export function preciosDeConfig(config: Config): PreciosOfertas {
  const de = (n: Frascos) => ({
    precio: Number(config[`enviosOferta${n}Precio`]),
    tachado: Number(config[`enviosOferta${n}Tachado`]) || null,
  });
  return { 2: de(2), 4: de(4), 6: de(6) };
}
