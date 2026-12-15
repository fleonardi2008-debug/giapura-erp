"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { guardarCarritoConfig, probarMailsCarrito } from "@/lib/actions/carrito";

export function CarritoConfig({
  activo,
  mailsPedido,
  responderA,
  claveCargada,
  numeros,
}: {
  activo: boolean;
  mailsPedido: boolean;
  responderA: string | null;
  claveCargada: boolean;
  numeros: { dejaronMail: number; conRecordatorio: number; volvieron: number; recuperados: number; bajas: number };
}) {
  const [pending, startTransition] = useTransition();
  const hacer = (accion: (d: FormData) => Promise<{ error?: string }>, datos: FormData, bien: string) =>
    startTransition(async () => {
      try {
        const res = await accion(datos);
        if (res.error) toast.error(res.error);
        else toast.success(bien);
      } catch {
        toast.error("No se pudo. Probá de nuevo.");
      }
    });
  const alEnviar = (accion: (d: FormData) => Promise<{ error?: string }>, bien: string) => (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    hacer(accion, new FormData(e.currentTarget), bien);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Mails a los clientes</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          A quien deja su mail en la pantalla de pago y no compra se le manda tres recordatorios en texto simple: a la hora, al día siguiente y a los tres días. Si compra, se cancelan. Además, cada cliente recibe un mail cuando su pedido se confirma (al acreditarse el pago) y otro cuando lo pasás a Preparado.
        </p>
        <p className="text-sm">
          Envío de mails: <strong>{claveCargada ? "conectado" : "falta la clave"}</strong>
          {!claveCargada && <span className="text-muted-foreground"> (RESEND_API_KEY, se carga en Vercel)</span>}
        </p>
        <form onSubmit={alEnviar(guardarCarritoConfig, "Guardado")} className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="carritoActivo" defaultChecked={activo} className="size-4" />
            Mandar los recordatorios de carrito abandonado
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="mailsPedidoActivo" defaultChecked={mailsPedido} className="size-4" />
            Mandar los mails de pedido confirmado y pedido enviado
          </label>
          <div className="space-y-2">
            <Label htmlFor="carritoResponderA">Las respuestas me llegan a</Label>
            <Input id="carritoResponderA" name="carritoResponderA" type="email" defaultValue={responderA ?? ""} placeholder="tu casilla de mail" className="max-w-sm" />
          </div>
          <Button type="submit" disabled={pending}>
            Guardar
          </Button>
        </form>
        <form onSubmit={alEnviar(probarMailsCarrito, "Te mandamos los cinco mails de prueba")} className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label htmlFor="para">Probar cómo se ven, mandándolos a</Label>
            <Input id="para" name="para" type="email" placeholder="tu casilla de mail" className="w-64" required />
          </div>
          <Button type="submit" variant="outline" disabled={pending || !claveCargada}>
            Mandar prueba
          </Button>
        </form>
        <p className="text-sm text-muted-foreground">
          Últimos 30 días: {numeros.dejaronMail} dejaron su mail · {numeros.conRecordatorio} con recordatorio · {numeros.volvieron} volvieron desde el mail ·{" "}
          <strong className="text-foreground">{numeros.recuperados} compraron después de volver</strong> · {numeros.bajas} se dieron de baja
        </p>
      </CardContent>
    </Card>
  );
}
