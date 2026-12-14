import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    // Las imágenes de la tienda quedan guardadas en el celular. Si se cambia una, va con otro nombre.
    return [{ source: "/inicio/v2/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
  experimental: {
    // Los pedidos de Zona Sur llevan la foto del comprobante. Vercel corta en 4,5 MB, así que 4 MB es el máximo útil.
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
