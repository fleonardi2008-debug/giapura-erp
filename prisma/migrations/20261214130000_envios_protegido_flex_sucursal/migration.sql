-- Flex y Andreani a sucursal "con envío protegido": $6.500 (tachado $10.990) y $8.900 (tachado $12.990).
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosFlexTachado" DECIMAL(14,2) NOT NULL DEFAULT 10990;
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosSucursalTachado" DECIMAL(14,2) NOT NULL DEFAULT 12990;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosFlexPrecio" SET DEFAULT 6500;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosSucursalPrecio" SET DEFAULT 8900;
UPDATE "ZonaSurConfig" SET "enviosFlexPrecio" = 6500, "enviosSucursalPrecio" = 8900 WHERE "id" = 'singleton';
