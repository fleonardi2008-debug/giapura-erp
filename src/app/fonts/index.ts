import localFont from "next/font/local";

/**
 * Tipografías del sistema y de las páginas de pedidos, guardadas en el proyecto (src/app/fonts).
 * Antes se bajaban de Google al publicar, y si Google no respondía en ese momento la publicación fallaba.
 */
export const geistSans = localFont({
  src: [{ path: "./geist-latin.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  variable: "--font-geist-sans",
});

export const geistMono = localFont({
  src: [{ path: "./geist-mono-latin.woff2", weight: "100 900", style: "normal" }],
  display: "swap",
  variable: "--font-geist-mono",
});

export const playfair = localFont({
  src: [{ path: "./playfair-latin.woff2", weight: "400 900", style: "normal" }],
  display: "swap",
  variable: "--font-playfair",
});

export const nanumPen = localFont({
  src: [{ path: "./nanum-pen-latin.woff2", weight: "400", style: "normal" }],
  display: "swap",
  variable: "--font-nanum-pen",
});
