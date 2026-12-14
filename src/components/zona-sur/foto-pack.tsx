import type { Pack } from "./pack";

/** La foto principal de la combinación elegida, en la versión liviana (600 px). */
export function FotoPack({ pack, className = "h-full w-full object-cover" }: { pack: Pack; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={pack.fotos[0].replace(".webp", "-chica.webp")} alt={pack.nombre} className={className} width={600} height={600} loading="lazy" decoding="async" />;
}
