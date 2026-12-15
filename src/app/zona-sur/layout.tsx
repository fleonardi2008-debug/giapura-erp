import type { Metadata } from "next";
import { nanumPen, playfair } from "../fonts";
import "@fontsource/aileron/700.css";
import "./zona-sur.css";

export const metadata: Metadata = {
  title: "Pedidos Zona Sur | Giapura",
  description: "Pedí tu pack de Giapura con envío a zona sur o retiro en un punto de encuentro.",
};

export default function ZonaSurLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${playfair.variable} ${nanumPen.variable}`}>{children}</div>;
}
