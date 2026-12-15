"use client";

const FRASES = ["🥜 Sin azúcar añadida", "Sin aceites añadidos", "Producción fresca", "Envío gratis desde $60.000 📦"];

const MENU = [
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
export function EncabezadoTienda({ whatsapp }: { whatsapp: string }) {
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
              {FRASES.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <nav className="gia-menu" aria-label="Menú">
        <a href="#inicio" className="gia-menu__logo" aria-label="Giapura, volver al inicio" onClick={(e) => ir(e, "#inicio")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/inicio/logo-blanco-recortado.png" alt="Giapura" width={116} height={36} />
        </a>
        <div className="gia-menu__links">
          {MENU.map((m) => (
            <a key={m.href} href={m.href} onClick={(e) => ir(e, m.href)}>
              {m.texto}
            </a>
          ))}
          <a
            href={contacto.href}
            {...(contacto.externo ? { target: "_blank", rel: "noopener noreferrer" } : { onClick: (e: React.MouseEvent<HTMLAnchorElement>) => ir(e, "#contacto") })}
          >
            Contacto
          </a>
        </div>
      </nav>
    </>
  );
}
