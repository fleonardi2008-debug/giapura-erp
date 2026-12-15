"use client";

import { useEffect, useRef, useState } from "react";

const CLAVE = "gia_pop_v1";
const ESPERA_MS = 6000;
/** Foto de la derecha del popup. Para cambiarla: reemplazar este archivo (con otro nombre si ya se publicó, para que no quede la vieja guardada). */
const FOTO = "/inicio/v2/popup-fran.webp";
const FOTO_ALT = "Fran, de Giapura, con gorro y barba de Papá Noel, mostrando un frasco de pasta de maní";

function guardar(valor: object) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(valor));
  } catch {}
}

/** El popup navideño: aparece a los 6 segundos en cada entrada, hasta que la persona deja su mail (después no vuelve a aparecer). */
export function PopupDescuento({ codigo, porcentaje, unico = false }: { codigo: string; porcentaje: number; unico?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const suscripto = useRef(false);
  const [email, setEmail] = useState("");
  const [paso, setPaso] = useState<"form" | "ok">("form");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(CLAVE) || "null");
      if (v?.hecho) return;
    } catch {}
    let id = 0;
    const mostrar = () => {
      // Si hay una ficha, el carrito o el pago abiertos, se espera.
      if (document.body.style.overflow === "hidden") id = window.setTimeout(mostrar, 4000);
      else ref.current?.showModal();
    };
    id = window.setTimeout(mostrar, ESPERA_MS);
    return () => window.clearTimeout(id);
  }, []);

  const cerrar = () => ref.current?.close();

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Ese mail no parece válido, revisalo e intentá de nuevo.");
      return;
    }
    setEnviando(true);
    setError("");
    try {
      const res = await fetch("/api/public/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), origen: "popup" }),
      });
      if (!res.ok) throw new Error();
      suscripto.current = true;
      guardar({ hecho: true });
      setPaso("ok");
    } catch {
      setError("Hubo un problema. Probá de nuevo en un rato.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <dialog
      ref={ref}
      className="gia-pop"
      aria-label={`${porcentaje}% de descuento navideño`}
      onClick={(e) => e.target === ref.current && cerrar()}
    >
      <button type="button" className="gia-pop__x" aria-label="Cerrar" onClick={cerrar}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
      <div className="gia-pop__grid">
        <div className="gia-pop__foto">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={FOTO} alt={FOTO_ALT} width={900} height={1200} loading="lazy" decoding="async" />
        </div>

        {paso === "form" ? (
          <div className="gia-pop__cuerpo">
            <p className="gia-pop__marca">
              <span aria-hidden="true">✦</span> <em>Navidad</em> <strong>Giapura</strong> <span aria-hidden="true">✦</span>
            </p>
            <h2>
              <em>Te regalamos</em>
              <strong>{porcentaje}% OFF</strong>
            </h2>
            <p className="gia-pop__texto">Para regalar o darte un gusto. Usalo en toda la tienda.</p>
            <p className="gia-pop__chico">Sin mínimo de compra · {unico ? "Un solo uso por persona" : "Por tiempo limitado"}</p>
            <form onSubmit={enviar} noValidate>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@mail.com" autoComplete="email" aria-label="Tu email" />
              <button type="submit" className="gia-pop__boton" disabled={enviando}>
                {enviando ? "Un momento..." : "Quiero mi descuento"}
              </button>
            </form>
            <p className="gia-pop__error" role="status" aria-live="polite">
              {error}
            </p>
            <p className="gia-pop__legal">
              Al registrarte, aceptás recibir mails de Giapura. Podés darte de baja cuando quieras. <a href="/envios/privacidad">Privacidad</a>
            </p>
            <button type="button" className="gia-pop__no" onClick={cerrar}>
              Seguir sin descuento
            </button>
          </div>
        ) : (
          <div className="gia-pop__cuerpo">
            <p className="gia-pop__marca">
              <span aria-hidden="true">✦</span> <em>Navidad</em> <strong>Giapura</strong> <span aria-hidden="true">✦</span>
            </p>
            <h2>
              <em>¡Listo! Tu código</em>
            </h2>
            <p className="gia-pop__codigo">
              <code>{codigo}</code>
              <button type="button" onClick={() => navigator.clipboard?.writeText(codigo).then(() => setCopiado(true), () => {})}>
                {copiado ? "¡Copiado!" : "Copiar"}
              </button>
            </p>
            <a className="gia-pop__boton" href="#gia-productos" onClick={cerrar}>
              Ir a comprar con mi {porcentaje}%
            </a>
            <p className="gia-pop__texto">Copiá el código y pegalo al pagar.</p>
            <button type="button" className="gia-pop__no" onClick={cerrar}>
              Seguir mirando
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
