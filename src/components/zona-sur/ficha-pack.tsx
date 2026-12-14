"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { porcentajeOff } from "@/lib/impa";
import { ALERGENOS, AVISO_CACAO, CONSERVACION, ENVIOS, GARANTIA, INFO_OFERTA, SIN_AGREGADOS, contenido, ingredientes } from "@/lib/packs-info";
import { CarruselFotos } from "./carrusel-fotos";
import { FotoPack } from "./foto-pack";
import type { Pack } from "./pack";
import { SelectorCacao } from "./selector-cacao";
import { BOTON_CANTIDAD, moneyAR } from "./pedido-form";

// Capturas de clientes (las mismas de la portada; quedaron afuera la 44, la 65 y la 67).
const TESTIMONIOS = Array.from({ length: 74 }, (_, i) => i + 1)
  .filter((n) => ![44, 65, 67].includes(n))
  .map((n) => `/inicio/v2/tj_${String(n).padStart(2, "0")}.webp`);

function Desplegable({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <details className="group border-b border-[var(--border)]">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
        {titulo}
        <span className="text-2xl leading-none font-normal transition-transform group-open:rotate-45">+</span>
      </summary>
      <div className="space-y-1 pb-4 text-sm leading-relaxed">{children}</div>
    </details>
  );
}

export function FichaPack({
  pack,
  otros,
  whatsapp,
  onAgregar,
  onVer,
  onCerrar,
}: {
  pack: Pack;
  otros: Pack[];
  whatsapp: string;
  onAgregar: (id: string, cantidad: number) => void;
  onVer: (id: string) => void;
  onCerrar: () => void;
}) {
  const [cantidad, setCantidad] = useState(1);
  const info = INFO_OFERTA[pack.frascos];
  const off = porcentajeOff(pack.tachado, pack.precio);
  const numero = whatsapp.replace(/\D/g, "");

  return (
    <div className="fixed inset-0 z-[100] overflow-y-auto bg-[var(--background)]" role="dialog" aria-modal="true" aria-label={pack.nombre}>
      <div className="sticky top-0 z-10 flex justify-end bg-[var(--background)]/90 px-4 py-3 backdrop-blur-md">
        <Button type="button" variant="outline" className="h-11 rounded-full px-4" onClick={onCerrar}>
          ← Volver a la tienda
        </Button>
      </div>

      <div className="mx-auto max-w-5xl space-y-14 px-4 pb-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 md:items-start">
          <div className="relative aspect-square overflow-hidden rounded-3xl bg-[var(--muted)]">
            {/* key: al cambiar de sabores el carrusel vuelve a la primera foto */}
            <CarruselFotos key={pack.id} fotos={pack.fotos} alt={pack.nombre} />
            {off && (
              <span className="absolute bottom-3 left-3 rounded-xl bg-[var(--accent)] px-2 py-1 text-sm font-bold text-[var(--accent-foreground)] shadow-md">
                {off}% OFF
              </span>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-3xl leading-tight">{info.titulo}</h2>
            <p className="flex items-baseline gap-3">
              <span className="text-2xl font-semibold">{moneyAR(pack.precio)}</span>
              {pack.tachado && pack.tachado > pack.precio && <s className="text-[var(--muted-foreground)]">{moneyAR(pack.tachado)}</s>}
            </p>
            <SelectorCacao frascos={pack.frascos} cacao={pack.cacao} onElegir={onVer} />
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" className={BOTON_CANTIDAD} disabled={cantidad === 1} aria-label="Uno menos" onClick={() => setCantidad(cantidad - 1)}>
                  −
                </Button>
                <span className="min-w-6 text-center text-lg font-semibold tabular-nums">{cantidad}</span>
                <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label="Uno más" onClick={() => setCantidad(cantidad + 1)}>
                  +
                </Button>
              </div>
              <Button type="button" size="lg" className="h-12 flex-1 rounded-full text-base" onClick={() => onAgregar(pack.id, cantidad)}>
                Agregar al carrito
              </Button>
            </div>
            <p>{info.descripcion}</p>
            {pack.cacao > 0 && <p className="text-sm font-semibold">{AVISO_CACAO}</p>}

            <div className="border-t border-[var(--border)]">
              <Desplegable titulo="Qué contiene">
                {contenido(pack.frascos, pack.cacao).map((t) => (
                  <p key={t}>{t}</p>
                ))}
                <p>{SIN_AGREGADOS}</p>
              </Desplegable>
              <Desplegable titulo="Ingredientes">
                {ingredientes(pack.frascos, pack.cacao).map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </Desplegable>
              <Desplegable titulo="Alérgenos">
                {pack.cacao > 0 && <p className="font-semibold">{AVISO_CACAO}</p>}
                {ALERGENOS.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </Desplegable>
              <Desplegable titulo="Conservación">
                <p>{CONSERVACION}</p>
              </Desplegable>
              <Desplegable titulo="Envíos">
                <p>{ENVIOS}</p>
              </Desplegable>
              <Desplegable titulo="Garantía">
                <p>{GARANTIA}</p>
                {numero && (
                  <a className="underline" href={`https://api.whatsapp.com/send?phone=${numero}`} target="_blank" rel="noopener noreferrer">
                    Escribinos por WhatsApp
                  </a>
                )}
              </Desplegable>
            </div>
          </div>
        </div>

        <section className="space-y-5">
          <h2 className="text-center text-2xl sm:text-3xl">Capturas reales de clientes que ya la probaron.</h2>
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3">
            {TESTIMONIOS.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="Captura de un mensaje de un cliente de Giapura" loading="lazy" width={650} height={650} className="h-auto w-[78%] shrink-0 snap-center rounded-2xl sm:w-80" />
            ))}
          </div>
        </section>

        {otros.length > 0 && (
          <section className="space-y-5 text-center">
            <h2 className="text-3xl">Sumá otro pack para regalar</h2>
            <div className="mx-auto grid max-w-2xl grid-cols-2 gap-3 sm:gap-5">
              {otros.map((p) => (
                <div key={p.id} className="flex flex-col gap-2 rounded-3xl border border-[var(--border)] bg-[var(--card)] p-2.5 sm:p-4">
                  <button type="button" className="aspect-square overflow-hidden rounded-2xl" onClick={() => onVer(p.id)} aria-label={`Ver ${p.nombre}`}>
                    <FotoPack pack={p} />
                  </button>
                  <h3 className="gia-pack-nombre text-base leading-tight">{INFO_OFERTA[p.frascos].titulo}</h3>
                  <p>
                    <span className="font-semibold">{moneyAR(p.precio)}</span>{" "}
                    {p.tachado && p.tachado > p.precio && <s className="text-sm text-[var(--muted-foreground)]">{moneyAR(p.tachado)}</s>}
                  </p>
                  <Button type="button" className="mt-auto h-11 w-full rounded-full" onClick={() => onAgregar(p.id, 1)}>
                    Agregar
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
