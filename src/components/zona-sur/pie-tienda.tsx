"use client";

import { useState } from "react";
import { NEGOCIO } from "@/lib/negocio";

/** Pie: mail para novedades, contacto y botón de arrepentimiento. */
export function PieTienda({ whatsapp }: { whatsapp: string }) {
  const [email, setEmail] = useState("");
  const [estado, setEstado] = useState<"" | "enviando" | "ok" | "invalido" | "fallo">("");
  const numero = whatsapp.replace(/\D/g, "");

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("enviando");
    try {
      const res = await fetch("/api/public/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      if (res.ok) setEmail("");
      setEstado(res.ok ? "ok" : "invalido");
    } catch {
      setEstado("fallo");
    }
  }

  return (
    <footer id="contacto" className="gia-pie">
      <h2>Sumate a las novedades</h2>
      <p>Dejanos tu mail para enterarte antes que nadie de la próxima tanda. (Por ahora sin sorpresas, pero seguro las haya).</p>
      <form onSubmit={enviar}>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@mail.com" aria-label="Tu email" />
        <button type="submit" disabled={estado === "enviando"}>
          Quiero enterarme
        </button>
      </form>
      <p className="gia-pie__aviso" role="status" aria-live="polite">
        {estado === "ok" && "¡Listo! Te vamos a avisar apenas haya novedades."}
        {estado === "invalido" && "Ese mail no parece válido, revisalo e intentá de nuevo."}
        {estado === "fallo" && "Hubo un problema. Probá de nuevo en un rato."}
      </p>
      <div className="gia-pie__links">
        <a href="https://www.instagram.com/giapura.mani" target="_blank" rel="noopener noreferrer">
          Instagram
        </a>
        <a href="/envios/privacidad">Política de privacidad</a>
        <a href="/envios/terminos">Términos y condiciones</a>
        {numero && (
          <>
            <a href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>
            <a
              className="gia-pie__arrepentimiento"
              href={`https://wa.me/${numero}?text=${encodeURIComponent("Hola, quiero usar el botón de arrepentimiento para mi compra.")}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Botón de arrepentimiento
            </a>
          </>
        )}
      </div>
      <p className="gia-pie__legal">
        {NEGOCIO.nombre} · {NEGOCIO.razonSocial} · CUIT {NEGOCIO.cuit}
      </p>
    </footer>
  );
}
