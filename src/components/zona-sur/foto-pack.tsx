import type { Pack } from "./pack";

/** La foto del pack con el encuadre elegido en el ERP. */
export function FotoPack({ pack, className = "h-full w-full object-cover" }: { pack: Pack; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pack.imagenUrl ?? "/inicio/frasco-bandera-v2.jpg"}
      alt={pack.nombre}
      className={className}
      style={{ objectPosition: pack.imagenPosicion, transform: `scale(${pack.imagenZoom})`, transformOrigin: pack.imagenPosicion }}
    />
  );
}
