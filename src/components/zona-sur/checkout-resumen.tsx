"use client";

import { useId, useState } from "react";
import { FotoPack } from "./foto-pack";
import type { Pack } from "./pack";
import { moneyAR } from "./pedido-form";

export type Cupon = {
  texto: string;
  escribir: (t: string) => void;
  aplicar: () => void;
  sacar: () => void;
  buscando: boolean;
  error: string | null;
  aplicado: { codigo: string; porcentaje: number } | null;
};

/** Resumen del pedido: packs, código de descuento y totales. */
export function CheckoutResumen({
  packs,
  cantidades,
  cupon,
  subtotal,
  descuento,
  envio,
  total,
}: {
  packs: Pack[];
  cantidades: Record<string, number>;
  cupon: Cupon;
  subtotal: number;
  descuento: number;
  /** null = todavía no eligió cómo recibirlo */
  envio: number | null;
  total: number;
}) {
  const id = useId();
  const enCarrito = packs.filter((p) => (cantidades[p.id] ?? 0) > 0);
  const ahorro = descuento + enCarrito.reduce((a, p) => a + Math.max(0, (p.tachado ?? 0) - p.precio) * cantidades[p.id], 0);
  return (
    <>
      <ul className="gia-co__items">
        {enCarrito.map((p) => (
          <li key={p.id}>
            <div className="gia-co__mini">
              <FotoPack pack={p} />
              <span aria-label={`Cantidad: ${cantidades[p.id]}`}>{cantidades[p.id]}</span>
            </div>
            <p>
              Llevate {p.frascos}
              <small>
                {p.frascos - p.cacao} maní + {p.cacao} con cacao
              </small>
            </p>
            <span className="tabular-nums">{moneyAR(p.precio * cantidades[p.id])}</span>
          </li>
        ))}
      </ul>

      <div className="gia-co__cupon">
        <div className="gia-co__campo">
          <input
            id={id}
            placeholder=" "
            value={cupon.texto}
            onChange={(e) => cupon.escribir(e.target.value)}
            // Enter aplica el código; no tiene que mandar el pedido.
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              cupon.aplicar();
            }}
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={30}
          />
          <label htmlFor={id}>Código de descuento</label>
        </div>
        <button type="button" disabled={!cupon.texto.trim() || cupon.buscando} onClick={cupon.aplicar}>
          {cupon.buscando ? "..." : "Aplicar"}
        </button>
      </div>
      {cupon.error && (
        <p className="gia-co__error" role="alert">
          {cupon.error}
        </p>
      )}
      {cupon.aplicado && (
        <span className="gia-co__etiqueta">
          🏷 {cupon.aplicado.codigo}
          <button type="button" aria-label={`Sacar el código ${cupon.aplicado.codigo}`} onClick={cupon.sacar}>
            ✕
          </button>
        </span>
      )}

      <dl className="gia-co__cuentas">
        <dt>Subtotal</dt>
        <dd>{moneyAR(subtotal)}</dd>
        {cupon.aplicado && descuento > 0 && (
          <>
            <dt>Descuento ({cupon.aplicado.porcentaje}%)</dt>
            <dd>−{moneyAR(descuento)}</dd>
          </>
        )}
        <dt>Envío</dt>
        <dd>{envio === null ? <span className="gia-co__gris">Elegí cómo recibirlo</span> : envio === 0 ? "Gratis" : moneyAR(envio)}</dd>
        <dt className="gia-co__total">Total</dt>
        <dd className="gia-co__total">
          <small>ARS</small>
          {moneyAR(total)}
        </dd>
      </dl>
      {ahorro > 0 && <p className="gia-co__ahorro">🏷 Ahorro total {moneyAR(ahorro)}</p>}
    </>
  );
}

/** El mismo resumen, plegado arriba de todo en el celular. */
export function ResumenPlegable({ total, children }: { total: number; children: React.ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <div className="gia-co__plegable">
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        <span>
          Resumen del pedido
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
            <path d="m2 4 4 4 4-4" />
          </svg>
        </span>
        <b className="tabular-nums">{moneyAR(total)}</b>
      </button>
      {abierto && <div>{children}</div>}
    </div>
  );
}
