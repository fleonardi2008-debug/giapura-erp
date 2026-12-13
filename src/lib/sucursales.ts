// Sucursales de Andreani donde se puede retirar. La lista sale de https://apis.andreani.com/v2/sucursales
// (guardada en sucursales-andreani.json).

export type Sucursal = {
  id: number;
  nombre: string;
  direccion: string;
  localidad: string;
  provincia: string;
  cp: string;
  lat: number;
  lng: number;
  /** Códigos postales que atiende */
  cps: string[];
};

const normalizar = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const textoSucursal = (s: Sucursal) => `Sucursal Andreani: ${s.nombre} — ${s.direccion}, ${s.localidad}`;

/** Las más cercanas a un código postal: primero las que lo atienden y después por distancia. */
export function sucursalesCercanas(lista: Sucursal[], cp: number, cantidad = 5): Sucursal[] {
  const atiende = (s: Sucursal) => s.cp === String(cp) || s.cps.includes(String(cp));
  // Punto de referencia: una que atienda ese CP o, si ninguna, la de CP más parecido.
  const referencia =
    lista.find(atiende) ??
    [...lista].sort((a, b) => Math.abs(Number(a.cp) - cp) - Math.abs(Number(b.cp) - cp))[0];
  if (!referencia) return [];
  const distancia = (s: Sucursal) =>
    Math.hypot(s.lat - referencia.lat, (s.lng - referencia.lng) * Math.cos((referencia.lat * Math.PI) / 180));
  return [...lista]
    .sort((a, b) => Number(atiende(b)) - Number(atiende(a)) || distancia(a) - distancia(b))
    .slice(0, cantidad);
}

export function buscarSucursales(lista: Sucursal[], busqueda: string, cantidad = 8): Sucursal[] {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  return lista
    .filter((s) => {
      const texto = normalizar(`${s.nombre} ${s.direccion} ${s.localidad} ${s.provincia} ${s.cp}`);
      return palabras.every((p) => texto.includes(p));
    })
    .slice(0, cantidad);
}
