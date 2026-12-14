ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosOferta2Precio" SET DEFAULT 23990;
UPDATE "ZonaSurConfig" SET "enviosOferta2Precio" = 23990 WHERE "enviosOferta2Precio" = 22660;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosOferta4Tachado" SET DEFAULT 45990;
UPDATE "ZonaSurConfig" SET "enviosOferta4Tachado" = 45990 WHERE "enviosOferta4Tachado" = 45320;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosOferta6Precio" SET DEFAULT 45990;
UPDATE "ZonaSurConfig" SET "enviosOferta6Precio" = 45990 WHERE "enviosOferta6Precio" = 45320;
ALTER TABLE "ZonaSurConfig" ALTER COLUMN "enviosOferta6Tachado" SET DEFAULT 67990;
UPDATE "ZonaSurConfig" SET "enviosOferta6Tachado" = 67990 WHERE "enviosOferta6Tachado" = 67980;
