-- Zona Sur pasa a los precios de IMPA (con precio tachado) y deja de tener descuento por pagar en efectivo.
UPDATE "ZonaSurConfig" SET "descuentoEfectivo" = 0 WHERE "id" = 'singleton';
