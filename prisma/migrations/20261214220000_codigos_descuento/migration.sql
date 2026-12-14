CREATE TABLE "CodigoDescuento" (
    "id" TEXT NOT NULL,
    "codigo" TEXT NOT NULL,
    "porcentaje" INTEGER NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "enPopup" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CodigoDescuento_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CodigoDescuento_codigo_key" ON "CodigoDescuento"("codigo");
ALTER TABLE "ZonaSurPedido" ADD COLUMN "codigoDescuento" TEXT;
INSERT INTO "CodigoDescuento" ("id", "codigo", "porcentaje", "enPopup") VALUES ('gia10', 'GIA10', 10, true);
