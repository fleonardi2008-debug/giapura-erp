"use client";

import { useEffect } from "react";

/** Abre WhatsApp con el pedido y deja el botón por si el cliente vuelve atrás. */
export function IrAWhatsapp({ url }: { url: string }) {
  useEffect(() => {
    // Una sola vez por pedido: si vuelve atrás desde WhatsApp no se abre de nuevo solo.
    const clave = `wa-${url.length}-${url.slice(-40)}`;
    try {
      if (sessionStorage.getItem(clave)) return;
      sessionStorage.setItem(clave, "1");
    } catch {
      // sin memoria del navegador: se abre igual
    }
    window.location.href = url;
  }, [url]);

  return (
    <a
      href={url}
      className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#25d366] px-6 text-base font-semibold text-white shadow-sm"
    >
      Abrir WhatsApp con mi pedido
    </a>
  );
}
