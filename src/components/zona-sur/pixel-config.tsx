"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { guardarPixel } from "@/lib/actions/pixel";

export function PixelConfig({ pixelId, avisoActivo }: { pixelId: string | null; avisoActivo: boolean }) {
  const [pending, startTransition] = useTransition();
  const guardar = (datos: FormData) =>
    startTransition(async () => {
      try {
        const res = await guardarPixel(datos);
        if (res.error) toast.error(res.error);
        else toast.success("Píxel guardado");
      } catch {
        toast.error("No se pudo guardar. Probá de nuevo.");
      }
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Píxel de Meta</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            guardar(new FormData(e.currentTarget));
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="space-y-2">
            <Label htmlFor="metaPixelId">Número del píxel</Label>
            <Input id="metaPixelId" name="metaPixelId" inputMode="numeric" defaultValue={pixelId ?? ""} className="w-56" placeholder="Vacío = apagado" />
          </div>
          <Button type="submit" disabled={pending}>
            Guardar
          </Button>
        </form>
        <p className="text-sm">
          Aviso de compras desde el servidor: <strong>{avisoActivo ? "clave cargada" : "falta la clave"}</strong>
          {!avisoActivo && <span className="text-muted-foreground"> (META_CAPI_TOKEN, se carga en Vercel)</span>}
        </p>
        <div className="space-y-1 text-sm text-muted-foreground">
          <p>En cada anuncio, pegá esto en &quot;Parámetros de URL&quot; para ver acá qué campaña y qué anuncio vende:</p>
          <code className="block rounded-lg bg-muted p-3 break-all select-all">
            {"utm_source=meta&utm_medium=pauta&utm_campaign={{campaign.name}}&utm_content={{ad.name}}"}
          </code>
        </div>
      </CardContent>
    </Card>
  );
}
