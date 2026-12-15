"use client";

import { useEffect, useState } from "react";

/**
 * Barra fija de abajo, solo en el celular: aparece cuando ya pasó la portada y se esconde cuando están a la vista
 * los packs o el pie, para no repetir el botón que ya tienen delante. Los carritos y fichas la tapan solos.
 */
export function BarraComprar({ desde }: { desde: string }) {
  const [ver, setVer] = useState(false);

  useEffect(() => {
    const ids: [string, string][] = [
      [".gia-hero", "hero"],
      ["#gia-productos", "packs"],
      ["#contacto", "pie"],
    ];
    const vistos: Record<string, boolean> = { hero: true, packs: false, pie: false };
    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        const clave = ids.find(([sel]) => document.querySelector(sel) === e.target)?.[1];
        if (clave) vistos[clave] = e.isIntersecting;
      }
      setVer(!vistos.hero && !vistos.packs && !vistos.pie);
    });
    for (const [sel] of ids) {
      const el = document.querySelector(sel);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  const ir = () => {
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector("#gia-productos")?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
  };

  return (
    <div className="gia-barra" data-ver={ver} aria-hidden={!ver}>
      <p>
        Desde <strong>{desde}</strong>
      </p>
      <button type="button" onClick={ir} tabIndex={ver ? 0 : -1}>
        Elegí mi pack
      </button>
    </div>
  );
}
