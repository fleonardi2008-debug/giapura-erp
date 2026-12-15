"use client";

import { useRef, useState } from "react";
import type { Receta } from "@/lib/recetas";

/** Recetas de las fiestas: videos verticales que se miran en la misma página. Solo suena el que se toca; al tocar otro, se pausa el anterior. */
export function SeccionRecetas({ recetas }: { recetas: Receta[] }) {
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [activo, setActivo] = useState<number | null>(null);

  if (recetas.length === 0) return null;

  const reproducir = (i: number) => {
    videos.current.forEach((v, k) => {
      if (k !== i) v?.pause();
    });
    setActivo(i);
    const v = videos.current[i];
    if (v) {
      v.controls = true;
      void v.play();
    }
  };

  const bajar = () => {
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector("#gia-productos")?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
  };

  return (
    <div className="gia-pagina" data-gia-listo="1">
      <section id="recetas" className="gia-rec" aria-label="Recetas para las fiestas">
        <div className="gia-patron gia-in" style={{ "--gia-op": 0.17 } as React.CSSProperties}>
          <div style={{ backgroundImage: "url('/inicio/v2/patron-mani-marron.webp')", backgroundSize: "460px auto" }} />
        </div>
        <div className="gia-rec__cab">
          <p className="gia-rec__eyebrow">Navidad Giapura</p>
          <h2>
            <em>Recetas para</em> <strong>las fiestas</strong>
          </h2>
          <p className="gia-rec__sub">Ideas con pasta de maní para la mesa navideña.</p>
        </div>

        <ul className="gia-rec__lista">
          {recetas.map((r, i) => (
            <li key={r.video} className="gia-rec__item">
              <div className="gia-rec__video">
                <video
                  ref={(el) => {
                    videos.current[i] = el;
                  }}
                  poster={r.portada}
                  preload="none"
                  playsInline
                  onEnded={() => setActivo(null)}
                >
                  <source src={r.video} type="video/mp4" />
                </video>
                {activo !== i && (
                  <button type="button" className="gia-rec__play" aria-label={`Ver la receta: ${r.titulo}`} onClick={() => reproducir(i)}>
                    <span aria-hidden="true">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </span>
                  </button>
                )}
              </div>
              <h3>{r.titulo}</h3>
              {r.detalle && <p>{r.detalle}</p>}
            </li>
          ))}
        </ul>

        <div className="gia-rec__cta">
          <button type="button" onClick={bajar}>
            Elegir mi pack →
          </button>
        </div>
      </section>
    </div>
  );
}
