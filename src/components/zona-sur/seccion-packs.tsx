"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { porcentajeOff } from "@/lib/impa";
import { FRASCOS, idPorDefecto, type Frascos } from "@/lib/ofertas";
import { INFO_OFERTA } from "@/lib/packs-info";
import { cn } from "@/lib/utils";
import { FotoPack } from "./foto-pack";
import type { Pack } from "./pack";
import { SelectorCacao } from "./selector-cacao";
import { BOTON_CANTIDAD, moneyAR } from "./pedido-form";

function Flecha({ nota }: { nota: string }) {
  return (
    <div className="gia-pack__nota" aria-hidden="true">
      <span className="gia-nota-texto">{nota}</span>
      <svg className="gia-nota-lado" viewBox="0 0 100 60">
        <path d="M4 9 C 26 -3 60 4 72 29 C 76 39 85 43 95 42" />
        <path d="M6 12 C 30 2 58 9 70 31" opacity=".55" />
        <path d="M85 32 C 89 37 93 40 96 42 C 92 45 88 49 84 55" />
      </svg>
      <span className="gia-nota-bajo">
        <svg className="gia-nb-cuerpo" viewBox="0 0 60 60" preserveAspectRatio="none">
          <path d="M30 3 C 14 12 46 22 29 34 C 23 40 30 48 30 60" />
          <path d="M33 5 C 20 13 44 20 31 30" opacity=".55" />
        </svg>
        <svg className="gia-nb-punta" viewBox="0 0 60 20">
          <path d="M30 0 L30 16" />
          <path d="M19 4 C 24 9 28 13 30 16 C 34 11 39 8 44 4" />
        </svg>
      </span>
    </div>
  );
}

export function SeccionPacks({
  packs,
  cantidades,
  onCambiar,
  onAgregar,
  onVer,
}: {
  packs: Pack[];
  cantidades: Record<string, number>;
  onCambiar: (id: string, delta: number) => void;
  onAgregar: (id: string, cantidad: number) => void;
  onVer: (id: string) => void;
}) {
  const fila = useRef<HTMLDivElement>(null);
  const [punto, setPunto] = useState(0);
  // La combinación de sabores elegida en cada tarjeta.
  const [elegidas, setElegidas] = useState<Record<Frascos, string>>({ 2: idPorDefecto(2), 4: idPorDefecto(4), 6: idPorDefecto(6) });

  // En el celular es un carrusel: el punto marcado sigue a la tarjeta que está al frente.
  useEffect(() => {
    const el = fila.current;
    const primera = el?.firstElementChild;
    if (!el || !primera) return;
    const marcar = () => {
      const paso = primera.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 0);
      setPunto(paso > 0 ? Math.round(el.scrollLeft / paso) : 0);
    };
    el.addEventListener("scroll", marcar, { passive: true });
    return () => el.removeEventListener("scroll", marcar);
  }, []);

  return (
    // data-gia-listo: el script de las secciones originales no tiene que tocar esta, la maneja React.
    <div className="gia-pagina gia-packs" data-gia-listo="1">
      <section className="gia-productos">
        <div className="gia-patron gia-in" style={{ "--gia-op": 0.17 } as React.CSSProperties}>
          <div style={{ backgroundImage: "url('/inicio/v2/patron-mani-marron.webp')", backgroundSize: "460px auto" }} />
        </div>
        <div className="gia-wrap gia-wrap--lg text-center">
          <p className="gia-navidad-pill">Descuentos navideños · por tiempo limitado</p>
          <p className="gia-comprar__eyebrow">Elegí tu pack</p>
          <h2>
            Llevá más, <span className="gia-grad">pagá menos</span>.
          </h2>
          <p className="gia-productos__sub">Envíos a todo el país con Andreani, y Flex en CABA y AMBA.</p>
          <p className="relative mb-2 font-bold">🚚 Envío gratis en compras desde $60.000</p>

          <div ref={fila} className="gia-productos__grid">
            {FRASCOS.map((frascos) => {
              const p = packs.find((v) => v.id === elegidas[frascos])!;
              const cantidad = cantidades[p.id] ?? 0;
              const { titulo, flecha, destacada } = INFO_OFERTA[frascos];
              return (
                <div key={frascos} className={cn("gia-pack", destacada && "gia-pack--destacada")}>
                  <Flecha nota={flecha} />
                  <div className="gia-pack__foto">
                    <button type="button" className="block h-full w-full cursor-pointer" onClick={() => onVer(p.id)} aria-label={`Ver ${p.nombre}`}>
                      <FotoPack pack={p} />
                    </button>
                    <span className="gia-pack__badge">{frascos} frascos</span>
                    {porcentajeOff(p.tachado, p.precio) && (
                      <span className="pointer-events-none absolute right-2 bottom-2 rounded-xl bg-[var(--accent)] px-2.5 py-1 text-base font-bold text-[var(--accent-foreground)] shadow-md">
                        {porcentajeOff(p.tachado, p.precio)}% OFF
                      </span>
                    )}
                  </div>
                  <h3 className="gia-pack__titulo">
                    <button type="button" className="cursor-pointer" onClick={() => onVer(p.id)}>
                      {titulo}
                    </button>
                  </h3>
                  <p className="gia-pack__precio">
                    <strong>{moneyAR(p.precio)}</strong>
                    {p.tachado && p.tachado > p.precio && <s>{moneyAR(p.tachado)}</s>}
                  </p>
                  <SelectorCacao frascos={frascos} cacao={p.cacao} onElegir={(id) => setElegidas((e) => ({ ...e, [frascos]: id }))} />
                  <div className="relative z-[2] mt-auto pt-1">
                    {cantidad === 0 ? (
                      <button type="button" className="gia-boton gia-boton--solid" onClick={() => onAgregar(p.id, 1)}>
                        <span className="gia-boton__txt">Agregar al carrito</span>
                        <span className="gia-boton__flecha" aria-hidden="true">
                          →
                        </span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between rounded-full bg-[var(--muted)]/60 p-1.5">
                        <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Quitar un ${p.nombre}`} onClick={() => onCambiar(p.id, -1)}>
                          −
                        </Button>
                        <span className="font-semibold" aria-live="polite">
                          {cantidad} en el carrito
                        </span>
                        <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Sumar un ${p.nombre}`} onClick={() => onCambiar(p.id, 1)}>
                          +
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="gia-productos__puntos" aria-hidden="true">
            {FRASCOS.map((f, i) => (
              <span key={f} className={cn(i === punto && "gia-on")} />
            ))}
          </div>

          {/* Prueba social: lo primero que ayuda a decidir está justo debajo de los precios */}
          <div className="gia-prueba">
            <p className="gia-prueba__dato">
              <strong>10 de cada 12</strong> personas eligieron Giapura en una degustación a ciegas.
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/inicio/v2/tj_01.webp" alt="Captura de un mensaje de un cliente de Giapura" width={650} height={650} loading="lazy" decoding="async" />
            <button
              type="button"
              onClick={() => document.querySelector("#gia-opiniones")?.scrollIntoView({ behavior: "smooth", block: "start" })}
            >
              Ver más opiniones →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
