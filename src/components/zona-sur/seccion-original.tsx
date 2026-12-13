"use client";

import { useEffect } from "react";

/** Un bloque de las secciones originales de la tienda (HTML generado, no lo escribe ningún cliente). */
export function SeccionOriginal({ html }: { html: string }) {
  return <div className="gia-pagina" dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Animaciones, carrusel de testimonios y diapositivas de la historia. Va después de las secciones. */
export function ScriptOriginal() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "/inicio/inicio.js";
    // En <head> y no en <body>: agregar nodos al body mientras React todavía lo está armando rompe la hidratación.
    document.head.appendChild(script);
    return () => script.remove();
  }, []);
  return null;
}
