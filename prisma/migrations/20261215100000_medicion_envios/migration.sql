-- Estadísticas propias de /envios y píxel de Meta.
CREATE TABLE "EnviosVisita" (
    "id" TEXT NOT NULL,
    "fuente" TEXT NOT NULL,
    "campania" TEXT,
    "anuncio" TEXT,
    "celular" BOOLEAN NOT NULL DEFAULT false,
    "vioPackAt" TIMESTAMP(3),
    "carritoAt" TIMESTAMP(3),
    "pagoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EnviosVisita_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EnviosVisita_createdAt_idx" ON "EnviosVisita"("createdAt");

ALTER TABLE "ZonaSurConfig" ADD COLUMN "metaPixelId" TEXT;
ALTER TABLE "ZonaSurPedido" ADD COLUMN "visitaId" TEXT;
ALTER TABLE "ZonaSurPedido" ADD COLUMN "metaDatos" JSONB;
ALTER TABLE "ZonaSurPedido" ADD COLUMN "metaAvisadoAt" TIMESTAMP(3);
