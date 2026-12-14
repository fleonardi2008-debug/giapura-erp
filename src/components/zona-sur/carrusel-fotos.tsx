"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Fotos deslizables con flechas y puntitos, como en la tienda original. */
export function CarruselFotos({ fotos, alt }: { fotos: string[]; alt: string }) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  const ir = (i: number) => {
    const el = pista.current;
    if (el) el.scrollTo({ left: Math.max(0, Math.min(fotos.length - 1, i)) * el.clientWidth, behavior: "smooth" });
  };
  const flecha = "absolute top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-[var(--card)]/85 text-xl shadow-md";

  return (
    <>
      <div
        ref={pista}
        onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {fotos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src} src={src} alt={alt} loading={i === 0 ? "eager" : "lazy"} className="h-full w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
      {fotos.length > 1 && (
        <>
          <button type="button" className={cn(flecha, "left-2")} aria-label="Foto anterior" onClick={() => ir(actual - 1)}>
            ‹
          </button>
          <button type="button" className={cn(flecha, "right-2")} aria-label="Foto siguiente" onClick={() => ir(actual + 1)}>
            ›
          </button>
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden="true">
            {fotos.map((src, i) => (
              <span key={src} className={cn("h-2 w-2 rounded-full ring-1 ring-black/20", i === actual ? "bg-[var(--primary)]" : "bg-white/70")} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
