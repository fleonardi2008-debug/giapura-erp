-- Precios y configuración propios de la página de envíos.
ALTER TABLE "Sku" ADD COLUMN "precioEnvios" DECIMAL(14,2);
ALTER TABLE "Sku" ADD COLUMN "precioEnviosTachado" DECIMAL(14,2);
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosFlexPrecio" DECIMAL(14,2) NOT NULL DEFAULT 6900;
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosDomicilioPrecio" DECIMAL(14,2) NOT NULL DEFAULT 10500;
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosSucursalPrecio" DECIMAL(14,2) NOT NULL DEFAULT 8500;
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosFlexPlazo" TEXT NOT NULL DEFAULT '1 a 3 días hábiles';
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosAndreaniPlazo" TEXT NOT NULL DEFAULT '3 a 10 días hábiles';
ALTER TABLE "ZonaSurConfig" ADD COLUMN "enviosCpAmba" TEXT NOT NULL DEFAULT '1000-1499' || chr(10) || '1600-1899';

-- Precios de los tres packs (se pueden cambiar desde Pedidos Envíos → Configurar).
UPDATE "Sku" SET "precioEnvios" = 13900, "precioEnviosTachado" = 15900 WHERE "nombre" = '2 Pasta de maní 100% maní - 350g' AND "activo" = true;
UPDATE "Sku" SET "precioEnvios" = 19900, "precioEnviosTachado" = 24900 WHERE "nombre" = '2 Pasta de maní Con Cacao - 350g' AND "activo" = true;
UPDATE "Sku" SET "precioEnvios" = 16900, "precioEnviosTachado" = 19900 WHERE "nombre" = '100% Maní + Con cacao' AND "activo" = true;
