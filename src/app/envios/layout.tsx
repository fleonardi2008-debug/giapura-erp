import type { Metadata } from "next";
import { Inter, Caveat } from "next/font/google";
import "@fontsource/aileron/700.css";
import "../zona-sur/zona-sur.css";
import "./inicio.css";
import "./packs.css";
import "./extras.css";
import "./checkout.css";

export const metadata: Metadata = {
  title: "Giapura",
  description: "Pedí tus packs de Giapura y te los mandamos a tu casa.",
};

const titulos = Inter({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-titulos",
});

// Letra a mano de las notas: esta trae los acentos, la anterior no.
const mano = Caveat({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-mano",
});

export default function EnviosLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${titulos.variable} ${mano.variable}`}>{children}</div>;
}
