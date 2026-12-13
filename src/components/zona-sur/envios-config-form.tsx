"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { guardarEnviosConfig } from "@/lib/actions/envios";

type Config = {
  flexPrecio: string;
  domicilioPrecio: string;
  domicilioTachado: string;
  flexTachado: string;
  sucursalTachado: string;
  sucursalPrecio: string;
  flexPlazo: string;
  andreaniPlazo: string;
  cpAmba: string;
};
type Pack = { id: string; nombre: string; precio: string; tachado: string };

export function EnviosConfigForm({ config, packs }: { config: Config; packs: Pack[] }) {
  const [pending, startTransition] = useTransition();

  function guardar(formData: FormData) {
    startTransition(async () => {
      try {
        const res = await guardarEnviosConfig(formData);
        if (res?.error) toast.error(res.error);
        else toast.success("Guardado");
      } catch {
        toast.error("No se pudo guardar. Probá de nuevo.");
      }
    });
  }

  const campo = (name: string, etiqueta: string, valor: string) => (
    <div className="space-y-2">
      <Label htmlFor={name}>{etiqueta}</Label>
      <Input id={name} name={name} defaultValue={valor} />
    </div>
  );

  return (
    <form action={guardar} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Precios de los packs</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">Dejá el precio vacío para que el pack no aparezca en la página.</p>
          {packs.map((p) => (
            <div key={p.id} className="grid items-end gap-2 rounded-xl border border-border p-3 sm:grid-cols-[1fr_9rem_9rem]">
              <div className="text-sm font-medium">{p.nombre}</div>
              {campo(`precio_${p.id}`, "Precio de venta", p.precio)}
              {campo(`tachado_${p.id}`, "Precio tachado", p.tachado)}
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Envíos</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          {campo("enviosFlexPrecio", "Flex", config.flexPrecio)}
          {campo("enviosDomicilioPrecio", "Andreani a domicilio", config.domicilioPrecio)}
          {campo("enviosSucursalPrecio", "Andreani a sucursal", config.sucursalPrecio)}
          {campo("enviosFlexTachado", "Flex: precio tachado (0 = sin tachar)", config.flexTachado)}
          {campo("enviosDomicilioTachado", "A domicilio: precio tachado", config.domicilioTachado)}
          {campo("enviosSucursalTachado", "A sucursal: precio tachado", config.sucursalTachado)}
          {campo("enviosFlexPlazo", "Plazo de Flex", config.flexPlazo)}
          {campo("enviosAndreaniPlazo", "Plazo de Andreani", config.andreaniPlazo)}
          <div className="space-y-2 sm:col-span-3">
            <Label htmlFor="enviosCpAmba">Códigos postales con Flex (CABA y AMBA), uno o un rango por línea</Label>
            <Textarea id="enviosCpAmba" name="enviosCpAmba" rows={5} defaultValue={config.cpAmba} placeholder={"1000-1499\n1600-1899"} />
          </div>
        </CardContent>
      </Card>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Guardando..." : "Guardar"}
      </Button>
    </form>
  );
}
