import { CACAO_POSIBLE, idVariante, sabores, type Frascos } from "@/lib/ofertas";
import { cn } from "@/lib/utils";

/** Cuántos de los frascos van con cacao. En la oferta de 2 no hay nada que elegir. */
export function SelectorCacao({ frascos, cacao, onElegir }: { frascos: Frascos; cacao: number; onElegir: (id: string) => void }) {
  const opciones = CACAO_POSIBLE[frascos];
  return (
    <div className="relative z-[2] space-y-1.5 text-center">
      {opciones.length > 1 && (
        <div className="flex items-center justify-center gap-2" role="radiogroup" aria-label="Cuántos frascos con cacao">
          <span className="text-sm font-semibold">Con cacao:</span>
          {opciones.map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={n === cacao}
              onClick={() => onElegir(idVariante(frascos, n))}
              className={cn(
                "h-10 w-10 cursor-pointer rounded-full border font-semibold tabular-nums",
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
