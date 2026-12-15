"use client";

import { useRef, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { activarCodigo, borrarCodigo, cambiarUnUso, crearCodigo, elegirCodigoDelPopup } from "@/lib/actions/codigos";

type Codigo = { id: string; codigo: string; porcentaje: number; activo: boolean; enPopup: boolean; unUsoPorPersona: boolean; pedidos: number };

export function CodigosDescuento({ codigos }: { codigos: Codigo[] }) {
  const [pending, startTransition] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const hacer = (accion: () => Promise<unknown>) =>
    startTransition(async () => {
      try {
        await accion();
      } catch {
        toast.error("No se pudo guardar. Probá de nuevo.");
      }
    });

  const crear = (datos: FormData) =>
    hacer(async () => {
      const res = await crearCodigo(datos);
      if (res.error) toast.error(res.error);
      else {
        toast.success("Código creado");
        form.current?.reset();
      }
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Códigos de descuento</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          El descuento se aplica sobre los packs, no sobre el envío. Cada código se puede usar sin límite, salvo que tildes "un solo uso por persona" al crearlo (se reconoce por mail, teléfono o DNI). Pausalo cuando quieras que deje de andar.
        </p>
        <form
          ref={form}
          onSubmit={(e) => {
            e.preventDefault();
            crear(new FormData(e.currentTarget));
          }}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="space-y-2">
            <Label htmlFor="codigo">Código</Label>
            <Input id="codigo" name="codigo" placeholder="VERANO15" className="w-44 uppercase" maxLength={30} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="porcentaje">Descuento %</Label>
            <Input id="porcentaje" name="porcentaje" type="number" min={1} max={90} className="w-28" required />
          </div>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input type="checkbox" name="unUsoPorPersona" className="size-4" />
            Un solo uso por persona
          </label>
          <Button type="submit" disabled={pending}>
            Agregar
          </Button>
        </form>

        <ul className="divide-y rounded-lg border">
          {codigos.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div>
                <p className="font-medium">
                  {c.codigo} — {c.porcentaje}%
                </p>
                <p className="text-sm text-muted-foreground">
                  {c.activo ? "Activo" : "Pausado"} · {c.pedidos} {c.pedidos === 1 ? "pedido" : "pedidos"}
                  {c.unUsoPorPersona && " · Un solo uso por persona"}
                  {c.enPopup && " · Es el del popup"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => hacer(() => elegirCodigoDelPopup(c.enPopup ? null : c.id))}>
                  {c.enPopup ? "Sacar del popup" : "Usar en el popup"}
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => hacer(() => cambiarUnUso(c.id, !c.unUsoPorPersona))}>
                  {c.unUsoPorPersona ? "Permitir varios usos" : "Un solo uso por persona"}
                </Button>
                <Button type="button" variant="outline" size="sm" disabled={pending} onClick={() => hacer(() => activarCodigo(c.id, !c.activo))}>
                  {c.activo ? "Pausar" : "Activar"}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={pending}
                  onClick={() => window.confirm(`¿Borrar el código ${c.codigo}?`) && hacer(() => borrarCodigo(c.id))}
                >
                  Borrar
                </Button>
              </div>
            </li>
          ))}
          {codigos.length === 0 && <li className="p-3 text-sm text-muted-foreground">Todavía no hay códigos.</li>}
        </ul>
      </CardContent>
    </Card>
  );
}
