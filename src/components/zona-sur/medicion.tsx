"use client";

import { useEffect } from "react";
import { iniciarPixel, medirMeta, medirPaso, medirPermanencia, type Producto } from "@/lib/medicion";

/** Enciende el píxel de Meta y anota la visita. */
export function MedirVisita({ pixelId }: { pixelId: string | null }) {
  useEffect(() => {
    if (pixelId) iniciarPixel(pixelId);
    medirPaso("visita");
    medirPermanencia();
  }, [pixelId]);
  return null;
}

/** Página de pago aprobado: avisa la compra a Meta, una sola vez por pedido. */
export function MedirCompra({ pixelId, pedidoId, productos, total }: { pixelId: string; pedidoId: string; productos: Producto[]; total: number }) {
  useEffect(() => {
    const clave = `gia_compra_${pedidoId}`;
    try {
      if (localStorage.getItem(clave)) return;
      localStorage.setItem(clave, "1");
    } catch {}
    iniciarPixel(pixelId);
    medirMeta("Purchase", productos, total, pedidoId);
    // Solo al entrar: los datos del pedido no cambian.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pixelId, pedidoId]);
  return null;
}
