"use client";

import { useEffect, useRef, useState } from "react";
import { CUPON } from "@/lib/envios";

const CLAVE = "gia_pop_v1";
const ESPERA_MS = 6000;
const SNOOZE_DIAS = 7;

function guardar(valor: object) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(valor));
  } catch {}
}

/** El popup del 10%: aparece a los 6 segundos y, si se cierra, no vuelve por 7 días. */
export function PopupDescuento() {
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
      if (v?.hecho || (v?.hasta && Date.now() < v.hasta)) return;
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
      aria-label="10% de descuento"
      onClick={(e) => e.target === ref.current && cerrar()}
      onClose={() => !suscripto.current && guardar({ hasta: Date.now() + SNOOZE_DIAS * 86400000 })}
    >
      {paso === "form" ? (
        <div className="gia-pop__cuerpo">
          <p className="gia-pop__bajada">Bienvenida</p>
          <h2>{CUPON.porcentaje}% de descuento</h2>
          <p>Dejanos tu mail y te damos un {CUPON.porcentaje}% OFF para usar en tu próxima compra.</p>
          <form onSubmit={enviar} noValidate>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@mail.com" autoComplete="email" aria-label="Tu email" />
            <button type="submit" className="gia-pop__boton" disabled={enviando}>
              Dame mi descuento
            </button>
          </form>
          <p className="gia-pop__error" role="status" aria-live="polite">
            {error}
          </p>
          <button type="button" className="gia-pop__no" onClick={cerrar}>
            No quiero mi descuento
          </button>
        </div>
      ) : (
        <div className="gia-pop__cuerpo">
          <p className="gia-pop__bajada">¡Listo!</p>
          <h2>Tu código</h2>
          <p className="gia-pop__codigo">
            <code>{CUPON.codigo}</code>
            <button type="button" onClick={() => navigator.clipboard?.writeText(CUPON.codigo).then(() => setCopiado(true), () => {})}>
              {copiado ? "¡Copiado!" : "Copiar"}
            </button>
          </p>
          <a className="gia-pop__boton" href="#gia-productos" onClick={cerrar}>
            Ir a comprar con mi {CUPON.porcentaje}%
          </a>
          <p>Copiá el código y pegalo al pagar.</p>
          <button type="button" className="gia-pop__no" onClick={cerrar}>
            Seguir mirando
          </button>
        </div>
      )}
    </dialog>
  );
}
