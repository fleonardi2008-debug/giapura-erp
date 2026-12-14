const FRASES = ["🥜 Sin azúcar añadida", "Sin aceites añadidos", "Producción fresca", "Envío gratis desde $60.000 📦"];

const MENU = [
  { texto: "Inicio", href: "#inicio" },
  { texto: "Producto", href: "#gia-productos" },
  { texto: "Preguntas Frecuentes", href: "#gia-faq" },
  { texto: "Contacto", href: "#contacto" },
];

/** Barra de anuncios (se desliza en el celular) y menú. */
export function EncabezadoTienda() {
  return (
    <header id="inicio">
      <div className="gia-anuncios" role="region" aria-label="Anuncios de la tienda">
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
        {MENU.map((m) => (
          <a key={m.href} href={m.href}>
            {m.texto}
          </a>
        ))}
      </nav>
    </header>
  );
}
