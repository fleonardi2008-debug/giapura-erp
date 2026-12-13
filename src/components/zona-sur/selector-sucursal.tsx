"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buscarSucursales, sucursalesCercanas, type Sucursal } from "@/lib/sucursales";
import { CAMPO, TarjetaOpcion } from "./pedido-form";

export function SelectorSucursal({
  cp,
  elegida,
  onElegir,
}: {
  cp: number;
  elegida: Sucursal | null;
  onElegir: (s: Sucursal) => void;
}) {
  const [lista, setLista] = useState<Sucursal[]>([]);
  const [busqueda, setBusqueda] = useState("");

  // La lista se descarga solo si la persona elige retirar en sucursal.
  useEffect(() => {
    import("@/lib/sucursales-andreani.json").then((m) => setLista(m.default as Sucursal[]));
  }, []);

  if (lista.length === 0) return <p className="text-sm text-[var(--muted-foreground)]">Cargando sucursales...</p>;

  const buscando = busqueda.trim().length > 1;
  const resultados = buscando ? buscarSucursales(lista, busqueda) : sucursalesCercanas(lista, cp);
  // La elegida queda siempre a la vista, aunque después se busque otra cosa.
  const mostradas = elegida && !resultados.some((s) => s.id === elegida.id) ? [elegida, ...resultados] : resultados;

  return (
    <div className="space-y-3">
      <p className="font-medium">¿En qué sucursal lo retirás?</p>
      <div className="space-y-2">
        <Label htmlFor="buscarSucursal">{buscando ? "Resultados" : "Te mostramos las más cercanas. O buscá por barrio o ciudad:"}</Label>
        <Input
          id="buscarSucursal"
          className={CAMPO}
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          // Enter busca; no tiene que mandar el pedido.
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder="Ej: Lanús"
        />
      </div>
      <div className="space-y-2" role="radiogroup" aria-label="Sucursal de Andreani">
        {mostradas.map((s) => (
          <TarjetaOpcion key={s.id} activo={elegida?.id === s.id} onClick={() => onElegir(s)}>
            <span className="font-medium">{s.nombre}</span>
            <span className="text-sm text-[var(--muted-foreground)]">
              {s.direccion}, {s.localidad} (CP {s.cp})
            </span>
          </TarjetaOpcion>
        ))}
        {mostradas.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">No hay sucursales con ese nombre. Borrá la búsqueda para ver las más cercanas.</p>}
      </div>
    </div>
  );
}
