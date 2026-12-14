import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Estadisticas, Fila } from "@/lib/estadisticas-envios";

const plata = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;
const porciento = (parte: number, todo: number) => (todo > 0 ? `${((parte / todo) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%` : "—");

function Tabla({ titulo, columna, filas }: { titulo: string; columna: string; filas: Fila[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{columna}</TableHead>
              {["Visitas", "Carrito", "Compras", "% que compra", "Ventas"].map((t) => (
                <TableHead key={t} className="text-right">
                  {t}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((f) => (
              <TableRow key={f.nombre}>
                <TableCell className="max-w-64 font-medium whitespace-normal">{f.nombre}</TableCell>
                <TableCell className="text-right tabular-nums">{f.visitas}</TableCell>
                <TableCell className="text-right tabular-nums">{f.carrito}</TableCell>
                <TableCell className="text-right tabular-nums">{f.compras}</TableCell>
                <TableCell className="text-right tabular-nums">{porciento(f.compras, f.visitas)}</TableCell>
                <TableCell className="text-right tabular-nums">{plata(f.ventas)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filas.length === 0 && <p className="py-3 text-sm text-muted-foreground">Todavía no hay datos en estos días.</p>}
      </CardContent>
    </Card>
  );
}

export function EstadisticasEnvios({ e }: { e: Estadisticas }) {
  const tarjetas = [
    { t: "Visitas", v: e.visitas.toLocaleString("es-AR") },
    { t: "Compras", v: e.compras.toLocaleString("es-AR") },
    { t: "% que compra", v: porciento(e.comprasMedidas, e.visitas) },
    { t: "Ventas", v: plata(e.ventas) },
    { t: "Compra promedio", v: e.compras ? plata(e.ventas / e.compras) : "—" },
  ];
  const pasos = [
    { t: "Entraron a la página", n: e.visitas },
    { t: "Abrieron un pack", n: e.vieronPack },
    { t: "Agregaron al carrito", n: e.carrito },
    { t: "Llegaron al pedido", n: e.pago },
    { t: "Compraron", n: e.comprasMedidas },
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tarjetas.map(({ t, v }) => (
          <div key={t} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{t}</p>
            <p className="text-xl font-semibold tabular-nums">{v}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Hasta dónde llegan</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {pasos.map(({ t, n }) => (
              <li key={t} className="flex items-baseline justify-between gap-3 py-2">
                <span>{t}</span>
                <span className="tabular-nums">
                  <strong>{n}</strong> <span className="inline-block w-16 text-right text-sm text-muted-foreground">{porciento(n, e.visitas)}</span>
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Tabla titulo="De dónde vienen" columna="Origen" filas={e.fuentes} />
      <Tabla titulo="Campañas y anuncios" columna="Campaña · anuncio" filas={e.anuncios} />
      <Tabla titulo="Celular o computadora" columna="Desde" filas={e.equipos} />

      <p className="text-sm text-muted-foreground">
        Una visita es una pestaña abierta: la misma persona puede contar más de una vez. Las compras son las pagadas por Mercado Pago (o por
        transferencia) que no estén canceladas.
        {e.compras > e.comprasMedidas && ` ${e.compras - e.comprasMedidas} no se pudieron unir a una visita, así que suman en el total pero no en los porcentajes ni en las tablas.`}
      </p>
    </div>
  );
}
