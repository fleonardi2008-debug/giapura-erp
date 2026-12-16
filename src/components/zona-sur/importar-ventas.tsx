"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { importarVentas } from "@/lib/actions/ventas-historicas";

export function ImportarVentas() {
  const [estado, accion, enviando] = useActionState(importarVentas, { mensaje: "" });
  return (
    <form action={accion} className="space-y-3">
      <label htmlFor="datos" className="block text-sm font-medium">
        Datos de las ventas
      </label>
      <textarea id="datos" name="datos" required rows={10} className="w-full rounded-lg border bg-card p-3 font-mono text-xs" />
      <Button type="submit" disabled={enviando}>
        {enviando ? "Cargando…" : "Cargar ventas"}
      </Button>
      <p role="status" className="text-sm">
        {estado.mensaje}
      </p>
    </form>
  );
}
