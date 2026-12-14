import type { Pack } from "./pack";

/** La foto principal de la combinación elegida. */
export function FotoPack({ pack, className = "h-full w-full object-cover" }: { pack: Pack; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={pack.fotos[0]} alt={pack.nombre} className={className} />;
}
