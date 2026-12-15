import { CACAO_POSIBLE, idVariante, sabores, type Frascos } from "@/lib/ofertas";
import { cn } from "@/lib/utils";

/** Cuántos de los frascos van con cacao. */
export function SelectorCacao({
  frascos,
  cacao,
  onElegir,
  izquierda,
}: {
  frascos: Frascos;
  cacao: number;
  onElegir: (id: string) => void;
  /** En la ficha va alineado a la izquierda, con la etiqueta arriba y botones de 44 px. */
  izquierda?: boolean;
}) {
  const opciones = CACAO_POSIBLE[frascos];
  return (
    <div className={cn("relative z-[2] space-y-2", izquierda ? "text-left" : "space-y-1.5 text-center")}>
      {opciones.length > 1 && (
        <div className={cn("flex flex-wrap items-center gap-2", izquierda ? "justify-start" : "justify-center")} role="radiogroup" aria-label="Cuántos frascos con cacao">
          <span className={cn("text-sm font-semibold", izquierda && "w-full")}>{izquierda ? "¿Cuántos con cacao?" : "Con cacao:"}</span>
          {opciones.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={n === cacao}
              onClick={() => onElegir(idVariante(frascos, n))}
              className={cn(
                "cursor-pointer rounded-full border font-semibold tabular-nums",
                izquierda ? "h-11 w-11" : "h-10 w-10",
                n === cacao
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border-[var(--border)] bg-[var(--card)]"
              )}
            >
              {n}
            </button>
          ))}
        </div>
      )}
      <p className="text-sm">{sabores(frascos, cacao)}</p>
    </div>
  );
}
