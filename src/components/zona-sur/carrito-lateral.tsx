"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ENVIO_GRATIS_DESDE } from "@/lib/envios";
import { idPorDefecto } from "@/lib/ofertas";
import { ENVIOS, GARANTIA, INFO_OFERTA } from "@/lib/packs-info";
import { FotoPack } from "./foto-pack";
import type { Pack } from "./pack";
import { BOTON_CANTIDAD, moneyAR } from "./pedido-form";

export function CarritoLateral({
  packs,
  cantidades,
  onCambiar,
  onCerrar,
  onPagar,
}: {
  packs: Pack[];
  cantidades: Record<string, number>;
  onCambiar: (id: string, delta: number) => void;
  onCerrar: () => void;
  onPagar: () => void;
}) {
  const [globo, setGlobo] = useState<"envio" | "garantia" | null>(null);
  const enCarrito = packs.filter((p) => (cantidades[p.id] ?? 0) > 0);
  const unidades = enCarrito.reduce((a, p) => a + cantidades[p.id], 0);
  const total = enCarrito.reduce((a, p) => a + cantidades[p.id] * p.precio, 0);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end" role="dialog" aria-modal="true" aria-label="Carrito">
      <div className="absolute inset-0 bg-[#240d08]/45 backdrop-blur-sm" onClick={onCerrar} />
      <div className="gia-cajon relative flex h-full w-[92%] max-w-md flex-col bg-[var(--background)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-2">
          <h2 className="text-2xl">
            Carrito <span className="ml-1 rounded-full bg-[var(--muted)] px-2.5 py-0.5 text-sm font-semibold">{unidades}</span>
          </h2>
          <Button type="button" variant="outline" className="h-10 w-10 rounded-full text-lg" aria-label="Cerrar el carrito" onClick={onCerrar}>
            ✕
          </Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-2">
          {unidades > 0 && (
            <div className="rounded-xl bg-[var(--muted)] p-3 text-sm" aria-live="polite">
              <p className="font-semibold">
                {total >= ENVIO_GRATIS_DESDE ? "🚚 ¡Tenés envío gratis!" : `🚚 Te faltan ${moneyAR(ENVIO_GRATIS_DESDE - total)} para el envío gratis`}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--background)]" aria-hidden="true">
                <div className="h-full rounded-full bg-[var(--primary)]" style={{ width: `${Math.min(100, (total / ENVIO_GRATIS_DESDE) * 100)}%` }} />
              </div>
            </div>
          )}
          {enCarrito.length === 0 && <p className="text-[var(--muted-foreground)]">Tu carrito está vacío.</p>}
          <ul className="space-y-4">
            {enCarrito.map((p) => (
              <li key={p.id} className="flex gap-3 border-b border-[var(--border)] pb-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                  <FotoPack pack={p} />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex justify-between gap-2">
                    <p className="font-medium">{p.nombre}</p>
                    <p className="font-semibold whitespace-nowrap">{moneyAR(p.precio * cantidades[p.id])}</p>
                  </div>
                  <p className="text-[var(--muted-foreground)]">
                    {moneyAR(p.precio)} {p.tachado && p.tachado > p.precio && <s>{moneyAR(p.tachado)}</s>}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Sacar uno de ${p.nombre}`} onClick={() => onCambiar(p.id, -1)}>
                      −
                    </Button>
                    <span className="min-w-5 text-center font-semibold tabular-nums">{cantidades[p.id]}</span>
                    <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Agregar uno de ${p.nombre}`} onClick={() => onCambiar(p.id, 1)}>
                      +
                    </Button>
                    <button type="button" className="ml-2 text-xs underline" onClick={() => onCambiar(p.id, -cantidades[p.id])}>
                      Quitar
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div>
              <p className="mb-2 font-semibold">Suma otro pack</p>
              <div className="flex snap-x gap-3 overflow-x-auto pb-2">
                {packs.filter((p) => p.id === idPorDefecto(p.frascos)).map((p) => (
                  <div key={p.id} className="flex w-64 shrink-0 snap-start items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-2">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl">
                      <FotoPack pack={p} />
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="line-clamp-2 font-medium">{INFO_OFERTA[p.frascos].titulo}</p>
                      <p>{moneyAR(p.precio)}</p>
                    </div>
                    <Button type="button" className="h-10 w-10 shrink-0 rounded-full text-lg" aria-label={`Sumar ${p.nombre}`} onClick={() => onCambiar(p.id, 1)}>
                      +
                    </Button>
                  </div>
                ))}
              </div>
            </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-3 text-sm font-semibold">
              <button type="button" className="text-left" aria-expanded={globo === "envio"} onClick={() => setGlobo(globo === "envio" ? null : "envio")}>
                🚚 Envío a todo el país ⓘ
              </button>
              <button type="button" className="text-left" aria-expanded={globo === "garantia"} onClick={() => setGlobo(globo === "garantia" ? null : "garantia")}>
                🛡️ Compra protegida ⓘ
              </button>
            </div>
            {globo && <p className="rounded-xl bg-[var(--primary)] p-3 text-sm text-[var(--primary-foreground)]">{globo === "envio" ? ENVIOS : GARANTIA}</p>}
          </div>
        </div>

        <div className="border-t border-[var(--border)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-end justify-between">
            <span className="font-semibold">Total estimado</span>
            <span className="text-2xl font-semibold tabular-nums">{moneyAR(total)}</span>
          </div>
          <p className="mb-3 text-xs text-[var(--muted-foreground)]">{total >= ENVIO_GRATIS_DESDE ? "El envío es gratis; lo elegís en el paso siguiente." : "El envío se elige y se calcula en el paso siguiente."}</p>
          <Button type="button" size="lg" className="h-12 w-full rounded-full text-base" disabled={unidades === 0} onClick={onPagar}>
            Pagar
          </Button>
        </div>
      </div>
    </div>
  );
}
