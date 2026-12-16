import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Linea, VentasEnvios } from "@/lib/ventas-envios";

const plata = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;
const pct = (parte: number, todo: number) => (todo > 0 ? `${((parte / todo) * 100).toLocaleString("es-AR", { maximumFractionDigits: 1 })}%` : "—");

/** Variación contra el período anterior, con signo y color. */
function Cambio({ ahora, antes }: { ahora: number; antes: number }) {
  if (antes <= 0) return <span className="text-xs text-muted-foreground">{ahora > 0 ? "sin datos antes" : ""}</span>;
  const v = ((ahora - antes) / antes) * 100;
  if (Math.abs(v) < 0.05) return <span className="text-xs text-muted-foreground">igual que antes</span>;
  return (
    <span className={`text-xs font-medium ${v > 0 ? "text-emerald-700" : "text-red-700"}`}>
      {v > 0 ? "▲" : "▼"} {Math.abs(v).toLocaleString("es-AR", { maximumFractionDigits: 0 })}% vs. período anterior
    </span>
  );
}

function TablaLineas({ titulo, ayuda, columna, filas, cantidad = "Pedidos", extra }: { titulo: string; ayuda?: string; columna: string; filas: Linea[]; cantidad?: string; extra?: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{titulo}</CardTitle>
        {ayuda && <p className="text-sm text-muted-foreground">{ayuda}</p>}
      </CardHeader>
      <CardContent>
        {filas.length === 0 ? (
          <p className="py-3 text-sm text-muted-foreground">Todavía no hay datos en estos días.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{columna}</TableHead>
                <TableHead className="text-right">{cantidad}</TableHead>
                {extra && <TableHead className="text-right">{extra}</TableHead>}
                <TableHead className="text-right">Ventas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filas.map((f) => (
                <TableRow key={f.nombre}>
                  <TableCell className="font-medium whitespace-normal">{f.nombre}</TableCell>
                  <TableCell className="text-right tabular-nums">{f.cantidad}</TableCell>
                  {extra && <TableCell className="text-right tabular-nums">{plata(f.extra ?? 0)}</TableCell>}
                  <TableCell className="text-right tabular-nums">{plata(f.ventas)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

function Grafico({ v }: { v: VentasEnvios }) {
  const max = Math.max(1, ...v.serie.map((b) => b.ventas));
  const dense = v.serie.length > 31;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{v.porHora ? "Ventas por hora (últimas 24 horas)" : v.porMes ? "Ventas por mes" : "Ventas por día"}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex h-44 items-end gap-px sm:gap-0.5" role="img" aria-label="Gráfico de ventas">
          {v.serie.map((b, i) => (
            <div key={`${b.etiqueta}-${i}`} className="group relative flex h-full min-w-0 flex-1 items-end">
              <div
                className="w-full rounded-t bg-[#4a1c05]"
                style={{ height: `${Math.max(b.ventas > 0 ? 3 : 0, (b.ventas / max) * 100)}%` }}
                title={`${b.etiqueta}: ${plata(b.ventas)} (${b.compras} ${b.compras === 1 ? "pedido" : "pedidos"})`}
              />
            </div>
          ))}
        </div>
        <div className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>{v.serie[0]?.etiqueta}</span>
          {!dense && v.serie.length > 8 && <span>{v.serie[Math.floor(v.serie.length / 2)]?.etiqueta}</span>}
          <span>{v.serie.at(-1)?.etiqueta}</span>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Pasá el mouse (o tocá) una barra para ver el monto de ese {v.porHora ? "horario" : v.porMes ? "mes" : "día"}.</p>
      </CardContent>
    </Card>
  );
}

export function VentasEnviosVista({ v }: { v: VentasEnvios }) {
  const { actual: a, anterior: b } = v;
  const tarjetas = [
    { t: "Ventas", v: plata(a.ventas), x: <Cambio ahora={a.ventas} antes={b.ventas} /> },
    { t: "Pedidos", v: a.compras.toLocaleString("es-AR"), x: <Cambio ahora={a.compras} antes={b.compras} /> },
    { t: "Ticket promedio", v: a.compras ? plata(a.ticket) : "—", x: <Cambio ahora={a.ticket} antes={b.ticket} /> },
    { t: "Visitas", v: a.visitas.toLocaleString("es-AR"), x: <Cambio ahora={a.visitas} antes={b.visitas} /> },
  ];
  const clientes = v.nuevos.clientes + v.recurrentes.clientes;
  const t = v.tiempo;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tarjetas.map((c) => (
          <div key={c.t} className="rounded-xl border bg-card p-4">
            <p className="text-sm text-muted-foreground">{c.t}</p>
            <p className="text-xl font-semibold tabular-nums">{c.v}</p>
            <p className="min-h-4">{c.x}</p>
          </div>
        ))}
      </div>

      <Grafico v={v} />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Clientes nuevos y recurrentes</CardTitle>
            <p className="text-sm text-muted-foreground">Recurrente es quien ya había comprado antes con el mismo mail.</p>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead />
                  <TableHead className="text-right">Clientes</TableHead>
                  <TableHead className="text-right">Pedidos</TableHead>
                  <TableHead className="text-right">Ventas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[
                  ["Nuevos", v.nuevos],
                  ["Recurrentes", v.recurrentes],
                ].map(([n, x]) => {
                  const d = x as VentasEnvios["nuevos"];
                  return (
                    <TableRow key={n as string}>
                      <TableCell className="font-medium">{n as string}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {d.clientes} <span className="text-xs text-muted-foreground">({pct(d.clientes, clientes)})</span>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{d.compras}</TableCell>
                      <TableCell className="text-right tabular-nums">{plata(d.ventas)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Tiempo en el sitio</CardTitle>
            <p className="text-sm text-muted-foreground">Se mide desde que se activó (visitas anteriores no lo tienen).</p>
          </CardHeader>
          <CardContent>
            {t.visitasMedidas === 0 ? (
              <p className="py-3 text-sm text-muted-foreground">Todavía no hay datos en estos días.</p>
            ) : (
              <ul className="divide-y">
                <li className="flex justify-between py-2">
                  <span>Tiempo promedio</span>
                  <strong className="tabular-nums">
                    {Math.floor(t.segundosPromedio / 60)} min {Math.round(t.segundosPromedio % 60)} s
                  </strong>
                </li>
                <li className="flex justify-between py-2">
                  <span>Hasta dónde bajan (promedio)</span>
                  <strong className="tabular-nums">{Math.round(t.scrollPromedio)}% de la página</strong>
                </li>
                <li className="flex justify-between py-2">
                  <span>Llegaron al 75% o más</span>
                  <strong className="tabular-nums">
                    {t.llegaronAl75} <span className="text-xs font-normal text-muted-foreground">({pct(t.llegaronAl75, t.visitasMedidas)})</span>
                  </strong>
                </li>
                <li className="flex justify-between py-2 text-sm text-muted-foreground">
                  <span>Visitas medidas</span>
                  <span className="tabular-nums">{t.visitasMedidas}</span>
                </li>
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <TablaLineas titulo="Ventas por pack" ayuda="Cantidad de packs vendidos y su valor, antes de descuentos y envío." columna="Pack" cantidad="Unidades" filas={v.packs} />
      <div className="grid gap-6 md:grid-cols-2">
        <TablaLineas titulo="Ventas por provincia" columna="Provincia" filas={v.provincias} />
        <TablaLineas titulo="Ventas por ciudad" columna="Ciudad" filas={v.ciudades} />
      </div>
      <TablaLineas
        titulo="Códigos de descuento"
        ayuda={`Pedidos con código: ${v.codigos.reduce((a, c) => a + c.cantidad, 0)}. Sin código: ${v.sinCodigo.compras} (${plata(v.sinCodigo.ventas)}). Descuento total entregado: ${plata(v.descuentos)}.`}
        columna="Código"
        extra="Descuento dado"
        filas={v.codigos}
      />
      <div className="grid gap-6 md:grid-cols-2">
        <TablaLineas titulo="Forma de entrega" columna="Entrega" filas={v.entregas} />
        <TablaLineas titulo="Medio de pago" columna="Pago" filas={v.pagos} />
      </div>

      <p className="text-sm text-muted-foreground">
        Las ventas incluyen los pedidos pagados por Mercado Pago o por transferencia que no estén cancelados, más las ventas anteriores cargadas (de esas no se conoce el código ni el medio de pago). La tienda es una sola página, así que “visitas por
        página” se ve en hasta dónde bajan: con el scroll medido se sabe qué secciones llegan a ver.
      </p>
    </div>
  );
}
