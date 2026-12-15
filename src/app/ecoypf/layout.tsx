import type { Metadata } from "next";
import { nanumPen, playfair } from "../fonts";
import "@fontsource/aileron/700.css";
import "../zona-sur/zona-sur.css";

export const metadata: Metadata = {
  title: "Desafío Eco YPF | Giapura",
  description: "Pedí tu pack de Giapura y te lo llevamos a tu casa.",
};

export default function EcoYpfLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${playfair.variable} ${nanumPen.variable}`}>{children}</div>;
}
