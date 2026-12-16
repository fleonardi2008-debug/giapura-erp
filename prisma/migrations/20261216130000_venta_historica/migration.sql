CREATE TABLE "VentaHistorica" (
    "numero" TEXT NOT NULL,
    "fecha" TIMESTAMP(3) NOT NULL,
    "cliente" TEXT NOT NULL,
    "email" TEXT NOT NULL DEFAULT '',
    "ciudad" TEXT NOT NULL DEFAULT '',
    "provincia" TEXT NOT NULL DEFAULT '',
    "cp" TEXT NOT NULL DEFAULT '',
    "total" DECIMAL(65,30) NOT NULL,
    "entrega" TEXT NOT NULL DEFAULT '',
    "items" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "VentaHistorica_pkey" PRIMARY KEY ("numero")
);

CREATE INDEX "VentaHistorica_fecha_idx" ON "VentaHistorica"("fecha");
