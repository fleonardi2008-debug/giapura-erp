"use client";

import { useEffect, useState } from "react";

/** Hasta cuándo dura la promo de las fiestas: el 1 de enero de 2027 a las 00:00, hora de Argentina. Pasada esa hora la franja se esconde sola. */
const FIN = new Date("2027-01-01T00:00:00-03:00").getTime();

const dos = (n: number) => String(n).padStart(2, "0");

function bajarAProductos(e: React.MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector("#gia-productos")?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
}

/** Franja de las fiestas con cuenta regresiva (al estilo de la de Voltra). */
export function CuentaRegresiva() {
  // Hasta que carga en el navegador se muestran guiones, así la franja ya ocupa su lugar y no se corre nada.
  const [resta, setResta] = useState<number | null>(null);

  useEffect(() => {
    const tic = () => setResta(Math.max(0, FIN - Date.now()));
    tic();
    const id = window.setInterval(tic, 1000);
    return () => window.clearInterval(id);
  }, []);

  if (resta === 0) return null;

  const seg = resta === null ? null : Math.floor(resta / 1000);
  const partes = [
    ["Días", seg === null ? "--" : dos(Math.floor(seg / 86400))],
    ["Horas", seg === null ? "--" : dos(Math.floor((seg % 86400) / 3600))],
    ["Min", seg === null ? "--" : dos(Math.floor((seg % 3600) / 60))],
    ["Seg", seg === null ? "--" : dos(seg % 60)],
  ] as const;

  return (
    <section className="gia-fiestas" aria-label="Fiestas con Giapura: cuenta regresiva">
      <div className="gia-fiestas__txt">
        <p className="gia-fiestas__titulo">
          <em>Fiestas con</em> <strong>Giapura</strong>
        </p>
        <p className="gia-fiestas__sub">Las ofertas navideñas cierran en</p>
      </div>
      <div className="gia-fiestas__reloj" role="timer" aria-label="Tiempo que queda hasta el 1 de enero">
        {partes.map(([nombre, valor], i) => (
          <span key={nombre} className="gia-fiestas__par">
            {i > 0 && (
              <span className="gia-fiestas__dos" aria-hidden="true">
                :
              </span>
            )}
            <span className="gia-fiestas__caja">
              <strong>{valor}</strong>
              <small>{nombre}</small>
            </span>
          </span>
        ))}
      </div>
      <a className="gia-fiestas__cta" href="#gia-productos" onClick={bajarAProductos}>
        Elegir mi pack
      </a>
    </section>
  );
}
