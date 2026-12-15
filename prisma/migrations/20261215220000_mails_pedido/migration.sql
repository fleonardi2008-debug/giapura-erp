ALTER TABLE "ZonaSurPedido" ADD COLUMN "mailConfirmadoAt" TIMESTAMP(3);
ALTER TABLE "ZonaSurPedido" ADD COLUMN "mailEnviadoAt" TIMESTAMP(3);
ALTER TABLE "ZonaSurConfig" ADD COLUMN "mailsPedidoActivo" BOOLEAN NOT NULL DEFAULT true;
-- Los pedidos que ya existen no reciben estos mails (ya se hablaron con cada cliente).
UPDATE "ZonaSurPedido" SET "mailConfirmadoAt" = NOW(), "mailEnviadoAt" = NOW();
