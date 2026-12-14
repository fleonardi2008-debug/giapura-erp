CREATE TABLE "CarritoAbandonado" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "items" JSONB NOT NULL,
    "mails" JSONB NOT NULL DEFAULT '[]',
    "programadoAt" TIMESTAMP(3),
    "volvioAt" TIMESTAMP(3),
    "compradoAt" TIMESTAMP(3),
    "bajaAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CarritoAbandonado_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CarritoAbandonado_email_key" ON "CarritoAbandonado"("email");
CREATE INDEX "CarritoAbandonado_programadoAt_idx" ON "CarritoAbandonado"("programadoAt");
ALTER TABLE "ZonaSurConfig" ADD COLUMN "carritoActivo" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "ZonaSurConfig" ADD COLUMN "carritoResponderA" TEXT;
