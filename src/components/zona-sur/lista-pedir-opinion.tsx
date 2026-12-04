"use client";

import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { whatsappUrl } from "@/lib/zona-sur-colegio";
import { cn } from "@/lib/utils";

type Persona = { clave: string; nombre: string; telefono: string; origen: string; pedidos: number };

// Cuáles ya se mandaron: se recuerda en este navegador, para saber por dónde ibas si cerrás la página.
const GUARDADO = "giapura-pedir-opinion-enviados";

function mensaje(nombre: string) {
  const primer = nombre.trim().split(/\s+/)[0] ?? "";
  const nombreLindo = primer.charAt(0).toUpperCase() + primer.slice(1).toLowerCase();
  return [
    `${nombreLindo} como andas?`,
    "Te escribo porque estoy queriendo mejorar el producto y fuiste una de las personas que compró en la última tanda.",
    "Armé un formulario rápido (tres minutos como mucho) para que me digas qué te pareció.",
    "https://tally.so/r/EqQOG4",
    "Entre los que respondan voy a regalar dos frascos de la próxima tanda 👀",
    "Gracias 🫶",
  ].join("\n");
}

export function ListaPedirOpinion({ personas }: { personas: Persona[] }) {
  const [enviados, setEnviados] = useState<Set<string>>(new Set());
  useEffect(() => {
    try {
      setEnviados(new Set(JSON.parse(localStorage.getItem(GUARDADO) ?? "[]")));
    } catch {
      // sin memoria del navegador: arranca vacío
    }
  }, []);

  function marcar(clave: string, enviado: boolean) {
    setEnviados((prev) => {
      const nuevo = new Set(prev);
      if (enviado) nuevo.add(clave);
      else nuevo.delete(clave);
      try {
        localStorage.setItem(GUARDADO, JSON.stringify([...nuevo]));
      } catch {
        // no pasa nada si no se puede guardar
      }
      return nuevo;
    });
  }

  if (personas.length === 0) {
    return <p className="text-muted-foreground">Todavía no hay pedidos marcados como entregados.</p>;
  }

  const listos = personas.filter((p) => enviados.has(p.clave)).length;

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium">
        Mandados: {listos} de {personas.length}
      </p>
      <div className="space-y-2">
        {personas.map((p) => {
          const hecho = enviados.has(p.clave);
          return (
            <div
              key={p.clave}
              className={cn(
                "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3",
                hecho && "opacity-60"
              )}
            >
              <div className="min-w-0">
                <div className="font-medium">{p.nombre}</div>
                <div className="text-xs text-muted-foreground">
                  {p.telefono} · {p.origen}
                  {p.pedidos > 1 && ` · ${p.pedidos} pedidos`}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={whatsappUrl(p.telefono, mensaje(p.nombre))}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => marcar(p.clave, true)}
                  className={cn(buttonVariants({ variant: hecho ? "outline" : "default", size: "sm" }))}
                >
                  {hecho ? "Mandar de nuevo" : "Mandar por WhatsApp"}
                </a>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input type="checkbox" checked={hecho} onChange={(e) => marcar(p.clave, e.target.checked)} className="size-4" />
                  Mandado
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
