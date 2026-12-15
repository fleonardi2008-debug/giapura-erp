"use client";

import { useEffect, useRef, useState } from "react";
import { CuentaRegresiva } from "./cuenta-regresiva";

const FRASES = ["Envío gratis desde $60.000 📦", "🥜 Sin azúcar añadida", "Sin aceites añadidos", "Producción fresca"];

const MENU_BASE = [
  { texto: "Inicio", href: "#inicio" },
  { texto: "Producto", href: "#gia-productos" },
  { texto: "Preguntas Frecuentes", href: "#gia-faq" },
];

/** Baja a una sección sin dejar el "#" pegado en la dirección (si queda, la próxima vez la página abre ahí). */
function ir(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
  e.preventDefault();
  const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (href === "#inicio") window.scrollTo({ top: 0, behavior: suave ? "smooth" : "auto" });
  else document.querySelector(href)?.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
}

/** Barra de anuncios (se desliza en el celular) y menú fijo: en el celular solo el logo, en la compu todo. */
export function EncabezadoTienda({ whatsapp, conRecetas = false }: { whatsapp: string; conRecetas?: boolean }) {
  // "Recetas" aparece en el menú solo cuando la sección existe.
  const MENU = conRecetas ? [...MENU_BASE.slice(0, 2), { texto: "Recetas", href: "#recetas" }, ...MENU_BASE.slice(2)] : MENU_BASE;
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const nav = useRef<HTMLElement>(null);

  // Con el menú abierto: Escape o tocar afuera lo cierra.
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAbierto(false);
      boton.current?.focus();
    };
    const afuera = (e: PointerEvent) => {
      if (nav.current && !nav.current.contains(e.target as Node)) setAbierto(false);
    };
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointerdown", afuera);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointerdown", afuera);
    };
  }, [abierto]);

  const numero = whatsapp.replace(/\D/g, "");
  const contacto = numero
    ? { href: `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent("Hola! Tengo una consulta sobre Giapura.")}`, externo: true }
    : { href: "#contacto", externo: false };

  return (
    <>
      <div id="inicio" className="gia-anuncios" role="region" aria-label="Anuncios de la tienda">
        <div className="gia-anuncios__pista">
          {[false, true].map((copia) => (
            <ul key={String(copia)} aria-hidden={copia || undefined} className={copia ? "gia-anuncios__copia" : undefined}>
              {[...FRASES, ...FRASES].map((f, i) => (
                <li key={`${f}-${i}`}>{f}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <nav ref={nav} className="gia-menu" aria-label="Menú">
        <button
          ref={boton}
          type="button"
          className="gia-menu__burger"
          aria-label={abierto ? "Cerrar el menú" : "Abrir el menú"}
          aria-expanded={abierto}
          aria-controls="gia-menu-panel"
          onClick={() => setAbierto(!abierto)}
        >
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            {abierto ? <path d="M6 6l14 14M20 6L6 20" /> : <path d="M4 7h18M4 13h18M4 19h18" />}
          </svg>
        </button>
        <a href="#inicio" className="gia-menu__logo" aria-label="Giapura, volver al inicio" onClick={(e) => { ir(e, "#inicio"); setAbierto(false); }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/inicio/logo-blanco-recortado.png" alt="Giapura" width={116} height={36} />
        </a>
        <div id="gia-menu-panel" className="gia-menu__links" data-abierto={abierto}>
          {MENU.map((m) => (
            <a
              key={m.href}
              href={m.href}
              onClick={(e) => {
                ir(e, m.href);
                setAbierto(false);
              }}
            >
              {m.texto}
            </a>
          ))}
          <a
            href={contacto.href}
            {...(contacto.externo
              ? { target: "_blank", rel: "noopener noreferrer", onClick: () => setAbierto(false) }
              : {
                  onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
                    ir(e, "#contacto");
                    setAbierto(false);
                  },
                })}
          >
            Contacto
          </a>
        </div>
      </nav>
      <CuentaRegresiva />
    </>
  );
}
