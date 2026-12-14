ALTER TABLE "CodigoDescuento" ADD COLUMN "unUsoPorPersona" BOOLEAN NOT NULL DEFAULT false;
INSERT INTO "CodigoDescuento" ("id", "codigo", "porcentaje", "unUsoPorPersona") VALUES ('fundadores10', 'FUNDADORES10', 10, true)
ON CONFLICT ("codigo") DO UPDATE SET "porcentaje" = 10, "activo" = true, "unUsoPorPersona" = true;
