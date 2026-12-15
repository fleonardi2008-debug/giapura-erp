import type { Metadata } from "next";
import localFont from "next/font/local";
import "@fontsource/aileron/700.css";
import "../zona-sur/zona-sur.css";
import "./inicio.css";
import "./packs.css";
import "./extras.css";
import "./checkout.css";

const DESCRIPCION = "Pasta de maní premium sin azúcar ni aceites añadidos. Armá tu pack y te lo mandamos a todo el país.";
const IMAGEN = { url: "/inicio/v2/og.jpg", width: 1200, height: 630, alt: "Frascos de pasta de maní Giapura" };

// Lo que se ve cuando alguien manda el link por WhatsApp, Instagram o redes. Si se cambia la imagen, va con otro nombre
// (WhatsApp y Meta guardan la anterior).
export const metadata: Metadata = {
  metadataBase: new URL("https://www.giapura.com.ar"),
  title: "Giapura",
  description: DESCRIPCION,
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "Giapura",
    url: "/",
    title: "Giapura | Pasta de maní premium",
    description: DESCRIPCION,
    images: [IMAGEN],
  },
  twitter: {
    card: "summary_large_image",
    title: "Giapura | Pasta de maní premium",
    description: DESCRIPCION,
    images: [IMAGEN.url],
  },
};

// Las tipografías de la tienda están guardadas en el proyecto (src/app/envios/fonts), no se bajan de Google al publicar:
// si Google no responde en ese momento, la publicación se caía.
const titulos = localFont({
  src: [
    { path: "./fonts/inter-latin.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/inter-latin-italic.woff2", weight: "100 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-titulos",
});

// Letra a mano de las notas: esta trae los acentos, la anterior no.
const mano = localFont({
  src: [{ path: "./fonts/caveat-latin.woff2", weight: "400 700", style: "normal" }],
  display: "swap",
  variable: "--font-mano",
});

// La itálica con serif del logo ("gia"): se usa en el popup navideño.
const serifLogo = localFont({
  src: [{ path: "./fonts/garamond-italic-latin.woff2", weight: "400 800", style: "italic" }],
  display: "swap",
  variable: "--font-logo-serif",
});

export default function EnviosLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${titulos.variable} ${mano.variable} ${serifLogo.variable}`}>{children}</div>;
}
