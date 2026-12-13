-- Andreani a domicilio "con envío protegido": $10.990, con $15.990 tachado.
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosDomicilioTachado" DECIMAL(14,2) NOT NULL DEFAULT 15990;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosDomicilioPrecio" SET DEFAULT 10990;
UPDATE "ZonaSurConfig" SET "enviosDomicilioPrecio" = 10990 WHERE "id" = 'singleton';
