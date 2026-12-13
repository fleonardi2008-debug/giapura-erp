"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ExportarRedchat() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function exportar() {
    setPending(true);
    try {
      const res = await fetch("/api/pedidos-envios/redchat", { method: "POST" });
      if (res.status === 204) {
        toast.info("No hay pedidos de Andreani pagados y pendientes para exportar");
        return;
      }
      if (!res.ok || !res.headers.get("Content-Type")?.startsWith("text/csv")) throw new Error();

      const url = URL.createObjectURL(await res.blob());
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = res.headers.get("Content-Disposition")?.match(/filename="(.+)"/)?.[1] ?? "redchat.csv";
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);

      toast.success("Archivo descargado. Los pedidos pasaron a Preparado.");
      router.refresh();
    } catch {
      toast.error("No se pudo exportar. Recargá la página y revisá si los pedidos siguen en Pendiente.");
    } finally {
      setPending(false);
    }
  }

  return (
    <Button type="button" onClick={exportar} disabled={pending}>
      {pending ? "Exportando..." : "Exportar para RedChat"}
    </Button>
  );
}
