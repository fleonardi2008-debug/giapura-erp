"use client";

import { useEffect } from "react";

/** Abre WhatsApp con el pedido y deja el botón por si el cliente vuelve atrás. */
export function IrAWhatsapp({ url, espera = 0 }: { url: string; espera?: number }) {
  useEffect(() => {
    // Una sola vez por pedido: si vuelve atrás desde WhatsApp no se abre de nuevo solo.
    const clave = `wa-${url.length}-${url.slice(-40)}`;
    // La espera le da tiempo al píxel a avisar la compra antes de salir de la página.
    const id = setTimeout(() => {
      try {
        if (sessionStorage.getItem(clave)) return;
        sessionStorage.setItem(clave, "1");
      } catch {
        // sin memoria del navegador: se abre igual
      }
      window.location.href = url;
    }, espera);
    return () => clearTimeout(id);
  }, [url, espera]);

  return (
    <a
      href={url}
      className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#25d366] px-6 text-base font-semibold text-white shadow-sm"
    >
      Abrir WhatsApp con mi pedido
    </a>
  );
}
