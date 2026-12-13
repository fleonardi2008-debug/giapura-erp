"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { crearPedidoEnvios } from "@/lib/actions/envios";
import { achicarImagen } from "@/lib/achicar-imagen";
import { porcentajeOff } from "@/lib/impa";
import { NOMBRE_FORMA, cpEnAmba, type FormaEnvio } from "@/lib/envios";
import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";
import { cn } from "@/lib/utils";
import { textoSucursal, type Sucursal } from "@/lib/sucursales";
import { SelectorSucursal } from "./selector-sucursal";
import { BOTON_CANTIDAD, CAMPO, Paso, Revelar, TarjetaOpcion, moneyAR } from "./pedido-form";

type Pack = {
  id: string;
  nombre: string;
  precio: number;
  tachado: number | null;
  imagenUrl: string | null;
  imagenPosicion: string;
  imagenZoom: number;
};
type Config = {
  flexPrecio: number;
  domicilioPrecio: number;
  /** Precio tachado de Andreani a domicilio (0 = no hay) */
  domicilioTachado: number;
  flexTachado: number;
  sucursalTachado: number;
  sucursalPrecio: number;
  flexPlazo: string;
  andreaniPlazo: string;
  cpAmba: string;
  cbuAlias: string | null;
  titularCuenta: string | null;
  whatsappContacto: string;
  /** Hay clave de Mercado Pago cargada: se puede pagar con tarjeta */
  tarjetaActiva: boolean;
};

export function EnviosPedidoForm({ config, packs }: { config: Config; packs: Pack[] }) {
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [datos, setDatos] = useState({
    cp: "",
    calle: "",
    numero: "",
    piso: "",
    ciudad: "",
    provincia: "",
    indicaciones: "",
    dni: "",
    clienteNombre: "",
    clienteEmail: "",
    clienteTelefono: "",
  });
  const [forma, setForma] = useState<FormaEnvio | "">("");
  // Se recuerda para qué código postal se eligió: si lo cambian, hay que volver a elegir.
  const [sucursal, setSucursal] = useState<{ cp: string; s: Sucursal } | null>(null);
  const [pending, startTransition] = useTransition();
  const [enviado, setEnviado] = useState(false);
  // El pedido (datos, envío y pago) se abre recién cuando la persona toca "Comprar".
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    if (!abierto) return;
    document.body.style.overflow = "hidden";
    // El botón "atrás" del celular cierra el pedido en lugar de salir de la página.
    history.pushState({ pedido: true }, "");
    const cerrar = () => setAbierto(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && history.back();
    window.addEventListener("popstate", cerrar);
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("popstate", cerrar);
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto]);
  // Se cobra por Mercado Pago. La transferencia queda solo como respaldo si no hay clave cargada.
  const conTarjeta = config.tarjetaActiva;

  const poner = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const cpValido = numeroDeCodigoPostal(datos.cp) !== null;
  const hayFlex = cpValido && cpEnAmba(datos.cp, config.cpAmba);
  // Si cambia el código postal y Flex deja de corresponder, se vuelve a elegir.
  const formaVigente: FormaEnvio | "" = forma === "FLEX" && !hayFlex ? "" : cpValido ? forma : "";

  const opciones: { forma: FormaEnvio; precio: number; plazo: string; detalle: string }[] = [
    ...(hayFlex
      ? [{ forma: "FLEX" as const, precio: config.flexPrecio, plazo: config.flexPlazo, detalle: "Te lo llevamos a tu puerta (CABA y AMBA)." }]
      : []),
    { forma: "DOMICILIO", precio: config.domicilioPrecio, plazo: config.andreaniPlazo, detalle: "Andreani te lo lleva a tu domicilio." },
    { forma: "SUCURSAL", precio: config.sucursalPrecio, plazo: config.andreaniPlazo, detalle: "Retirás en la sucursal de Andreani que elijas." },
  ];
  const tachadoDe: Record<FormaEnvio, number> = {
    FLEX: config.flexTachado,
    DOMICILIO: config.domicilioTachado,
    SUCURSAL: config.sucursalTachado,
  };
  const elegida = opciones.find((o) => o.forma === formaVigente);
  const sucursalElegida = sucursal && sucursal.cp === datos.cp.trim() ? sucursal.s : null;

  const subtotal = packs.reduce((a, p) => a + (cantidades[p.id] ?? 0) * p.precio, 0);
  const unidades = Object.values(cantidades).reduce((a, c) => a + c, 0);
  const total = subtotal + (elegida && subtotal > 0 ? elegida.precio : 0);

  function cambiar(id: string, delta: number) {
    setCantidades((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));
  }

  // Pedido ya escrito para mandárselo a Fran por WhatsApp: se abre al confirmar, el cliente solo toca "enviar".
  function mensaje() {
    const plata = (n: number) => `$${n.toLocaleString("es-AR")}`;
    const calle = [datos.calle.trim(), datos.numero.trim()].filter(Boolean).join(" ");
    return [
      `👋 Hola Fran! Soy ${datos.clienteNombre.trim()}, hice un pedido:`,
      "",
      ...packs
        .filter((p) => (cantidades[p.id] ?? 0) > 0)
        .map((p) => `🥜 ${cantidades[p.id]} × ${p.nombre} (${plata(cantidades[p.id] * p.precio)})`),
      "",
      `📦 Envío: ${formaVigente ? NOMBRE_FORMA[formaVigente] : ""}${elegida ? ` (${plata(elegida.precio)})` : ""}`,
      formaVigente === "SUCURSAL" && sucursalElegida ? `🏤 ${textoSucursal(sucursalElegida)}` : null,
      `📍 Dirección: ${calle}`,
      datos.piso.trim() ? `🏢 Piso/Depto: ${datos.piso.trim()}` : null,
      `🏙️ Localidad: ${[datos.ciudad.trim(), datos.provincia.trim()].filter(Boolean).join(", ")}`,
      `📮 Código postal: ${datos.cp.trim()}`,
      datos.indicaciones.trim() ? `📝 Indicaciones: ${datos.indicaciones.trim()}` : null,
      formaVigente && formaVigente !== "FLEX" ? `🪪 DNI: ${datos.dni.trim()}` : null,
      "",
      `🏦 Total pagado por transferencia: ${plata(total)}`,
      `📱 Teléfono: ${datos.clienteTelefono.trim()}`,
      `✉️ Mail: ${datos.clienteEmail.trim()}`,
    ]
      .filter((linea) => linea !== null)
      .join("\n");
  }
  const urlWhatsapp = () => {
    const numero = config.whatsappContacto.replace(/\D/g, "");
    return numero ? `https://api.whatsapp.com/send?phone=${numero}&text=${encodeURIComponent(mensaje())}` : null;
  };

  function enviar(formData: FormData) {
    if (unidades === 0) {
      toast.error("Elegí al menos un pack");
      return;
    }
    if (!formaVigente) {
      toast.error("Escribí tu código postal y elegí cómo recibirlo");
      document.getElementById("envio")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (formaVigente === "SUCURSAL" && !sucursalElegida) {
      toast.error("Elegí en qué sucursal lo retirás");
      document.getElementById("envio")?.scrollIntoView({ behavior: "smooth" });
      return;
    }
    const items = packs.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ skuId: p.id, cantidad: cantidades[p.id] }));
    formData.set("items", JSON.stringify(items));
    formData.set("forma", formaVigente);
    if (formaVigente === "SUCURSAL" && sucursalElegida) formData.set("sucursalId", String(sucursalElegida.id));
    formData.set("metodoPago", conTarjeta ? "TARJETA" : "TRANSFERENCIA");

    startTransition(async () => {
      try {
        // La foto del comprobante del celular pesa varios MB: se achica antes de mandarla.
        const comprobante = formData.get("comprobante");
        if (comprobante instanceof File && comprobante.size > 0 && comprobante.type.startsWith("image/")) {
          try {
            formData.set("comprobante", await achicarImagen(comprobante, 1600, 0.8));
          } catch {
            // Si no se puede achicar, se manda como está (el servidor avisa si es demasiado grande).
          }
        }
        const res = await crearPedidoEnvios(formData);
        if (res?.error) {
          toast.error(res.error);
          return;
        }
        if (res && "pagarEn" in res && res.pagarEn) {
          // A pagar en Mercado Pago; al volver se confirma y se abre WhatsApp.
          window.location.href = res.pagarEn;
          return;
        }
        setEnviado(true);
        const url = urlWhatsapp();
        if (url) window.location.href = url;
      } catch {
        toast.error("No pudimos enviar tu pedido. Revisá tu conexión y probá de nuevo.");
      }
    });
  }

  if (enviado) {
    const url = urlWhatsapp();
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="gia-entra text-3xl font-semibold">¡Listo, {datos.clienteNombre.trim().split(" ")[0]}!</h1>
        <p className="text-[var(--muted-foreground)]">
          Recibimos tu pedido. {elegida && <>Llega en {elegida.plazo} por {NOMBRE_FORMA[elegida.forma]}.</>}
        </p>
        {url && (
          <>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#25d366] px-6 text-base font-semibold text-white shadow-sm"
            >
              Abrir WhatsApp con mi pedido
            </a>
            <p className="text-xs text-[var(--muted-foreground)]">
              Tu pedido ya quedó cargado. Si no se abrió WhatsApp, tocá el botón y después &quot;enviar&quot;.
            </p>
          </>
        )}
      </div>
    );
  }

  const campo = (
    nombre: keyof typeof datos,
    etiqueta: string,
    extra: React.ComponentProps<typeof Input> = {},
    ancho = ""
  ) => (
    <div className={cn("space-y-2", ancho)}>
      <Label htmlFor={nombre}>{etiqueta}</Label>
      <Input id={nombre} name={nombre} className={CAMPO} value={datos[nombre]} onChange={poner(nombre)} {...extra} />
    </div>
  );

  return (
    <form action={enviar} id="gia-productos" className="mx-auto max-w-2xl scroll-mt-4 space-y-8 px-4 pt-10 pb-6 sm:px-6 sm:pt-14">

      <section className="space-y-5">
        <Paso n={1} titulo="Elegí tus packs" nota="Dos frascos de 350g en cada pack" />
        {packs.length === 0 && <p className="text-sm text-[var(--muted-foreground)]">Todavía no hay packs cargados.</p>}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {packs.map((p) => {
            const cantidad = cantidades[p.id] ?? 0;
            const off = porcentajeOff(p.tachado, p.precio);
            return (
              <div
                key={p.id}
                className={cn(
                  "flex flex-col gap-2 rounded-3xl border bg-[var(--card)] p-2.5 text-center transition-all duration-300 sm:gap-3 sm:p-4",
                  cantidad > 0 ? "border-[var(--primary)] ring-1 ring-[var(--primary)]" : "border-[var(--border)]"
                )}
              >
                <div className="relative aspect-square overflow-hidden rounded-2xl bg-[var(--muted)]">
                  {p.imagenUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.imagenUrl}
                      alt={p.nombre}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: p.imagenPosicion, transform: `scale(${p.imagenZoom})`, transformOrigin: p.imagenPosicion }}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[var(--muted-foreground)]">giapura.</div>
                  )}
                  {off && (
                    <span className="absolute top-2 left-2 rounded-xl bg-[var(--accent)] px-2 py-1 text-sm font-bold text-[var(--accent-foreground)] shadow-md">
                      {off}% OFF
                    </span>
                  )}
                </div>
                <h3 className="gia-pack-nombre text-base leading-tight sm:text-xl">{p.nombre}</h3>
                <div>
                  {p.tachado && p.tachado > p.precio && (
                    <p className="text-sm text-[var(--muted-foreground)] line-through">{moneyAR(p.tachado)}</p>
                  )}
                  <p className="text-lg font-semibold sm:text-xl">{moneyAR(p.precio)}</p>
                </div>
                <div className="mt-auto flex items-center justify-between rounded-full bg-[var(--muted)]/60 p-1">
                  <Button type="button" variant="outline" className={BOTON_CANTIDAD} disabled={cantidad === 0} aria-label={`Quitar un ${p.nombre}`} onClick={() => cambiar(p.id, -1)}>
                    −
                  </Button>
                  <span className="min-w-6 text-center text-lg font-semibold tabular-nums" aria-live="polite">
                    {cantidad}
                  </span>
                  <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Sumar un ${p.nombre}`} onClick={() => cambiar(p.id, 1)}>
                    +
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div
        className={cn(abierto ? "fixed inset-0 z-[100] overflow-y-auto bg-[var(--background)]" : "hidden")}
        role="dialog"
        aria-modal="true"
        aria-label="Tu pedido"
      >
        <div className="mx-auto max-w-2xl space-y-8 px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-3xl">Tu pedido</h2>
            <Button type="button" variant="outline" className="h-11 rounded-full px-4" onClick={() => history.back()}>
              Seguir mirando
            </Button>
          </div>

          <ul className="space-y-2">
            {packs
              .filter((p) => (cantidades[p.id] ?? 0) > 0)
              .map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{p.nombre}</p>
                    <p className="text-[var(--muted-foreground)]">{moneyAR(p.precio * cantidades[p.id])}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Sacar uno de ${p.nombre}`} onClick={() => cambiar(p.id, -1)}>
                      −
                    </Button>
                    <span className="min-w-5 text-center font-semibold tabular-nums">{cantidades[p.id]}</span>
                    <Button type="button" variant="outline" className={BOTON_CANTIDAD} aria-label={`Agregar uno de ${p.nombre}`} onClick={() => cambiar(p.id, 1)}>
                      +
                    </Button>
                  </div>
                </li>
              ))}
            {unidades === 0 && <li className="text-sm text-[var(--muted-foreground)]">No quedan packs en tu pedido.</li>}
          </ul>

      <Revelar className="space-y-4">
        <Paso n={2} titulo="¿A dónde lo mandamos?" />
        <div className="grid gap-4 sm:grid-cols-2">
          {campo("cp", "Código postal", { inputMode: "numeric", autoComplete: "postal-code", placeholder: "Ej: 1878", maxLength: 8, required: true })}
          {campo("ciudad", "Localidad", { autoComplete: "address-level2", required: true })}
          {campo("calle", "Calle", { autoComplete: "address-line1", required: true }, "sm:col-span-2")}
          {campo("numero", "Número", { inputMode: "numeric", placeholder: "S/N si no tiene" })}
          {campo("piso", "Piso / Dpto (opcional)", { autoComplete: "address-line2" })}
          {campo("provincia", "Provincia", { autoComplete: "address-level1" })}
          {campo("indicaciones", "Indicaciones (opcional)", { placeholder: "Ej: timbre 2, portón negro" })}
        </div>
      </Revelar>

      <Revelar className="space-y-4">
        <div id="envio">
          <Paso n={3} titulo="¿Cómo lo recibís?" />
        </div>
        {!cpValido ? (
          <p className="text-sm text-[var(--muted-foreground)]">Escribí tu código postal para ver las opciones de envío.</p>
        ) : (
          <div className="space-y-3" role="radiogroup" aria-label="Cómo lo recibís">
            {opciones.map((o) => (
              <TarjetaOpcion key={o.forma} activo={formaVigente === o.forma} onClick={() => setForma(o.forma)}>
                <span className="flex flex-wrap items-baseline gap-x-2 font-medium">
                  <span>{NOMBRE_FORMA[o.forma]}</span>
                  {tachadoDe[o.forma] > o.precio && (
                    <span className="font-normal text-[var(--muted-foreground)] line-through">{moneyAR(tachadoDe[o.forma])}</span>
                  )}
                  <span>{moneyAR(o.precio)}</span>
                </span>
                <span className="text-sm text-[var(--muted-foreground)]">
                  {o.detalle} Llega en {o.plazo}.
                </span>
              </TarjetaOpcion>
            ))}
          </div>
        )}
        {formaVigente === "SUCURSAL" && (
          <div className="gia-aparece">
            <SelectorSucursal
              cp={numeroDeCodigoPostal(datos.cp)!}
              elegida={sucursalElegida}
              onElegir={(s) => setSucursal({ cp: datos.cp.trim(), s })}
            />
          </div>
        )}
        {formaVigente && formaVigente !== "FLEX" && (
          <div className="gia-aparece">
            {campo("dni", "DNI de quien recibe (lo pide Andreani)", { inputMode: "numeric", placeholder: "Solo números", required: true }, "sm:max-w-72")}
          </div>
        )}
      </Revelar>

      <Revelar className="space-y-4">
        <Paso n={4} titulo={conTarjeta ? "Pago" : "Pago por transferencia"} />
        {conTarjeta && (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 text-sm">
            <p className="font-medium">Pagás con Mercado Pago</p>
            <p className="text-[var(--muted-foreground)]">
              Crédito, débito o tu saldo de Mercado Pago, de forma segura. Al tocar el botón de abajo se abre la pantalla de pago.
            </p>
          </div>
        )}
        {!conTarjeta && (
          <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4">
            {config.cbuAlias ? (
              <p className="text-sm">
                Transferí <strong>{moneyAR(total)}</strong> a: <strong>{config.cbuAlias}</strong>
                {config.titularCuenta && <> — {config.titularCuenta}</>}
              </p>
            ) : (
              <p className="text-sm text-[var(--muted-foreground)]">Te pasamos el alias por WhatsApp apenas mandes el pedido.</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="comprobante">Comprobante de la transferencia</Label>
              <Input id="comprobante" name="comprobante" type="file" accept="image/*" className="h-12 pt-2.5 text-base" required />
            </div>
          </div>
        )}
      </Revelar>

      <Revelar className="space-y-4">
        <Paso n={5} titulo="Tus datos" />
        <div className="grid gap-4 sm:grid-cols-2">
          {campo("clienteNombre", "Nombre y apellido", { autoComplete: "name", required: true }, "sm:col-span-2")}
          {campo("clienteEmail", "Mail", { type: "email", inputMode: "email", autoComplete: "email", required: true })}
          {campo("clienteTelefono", "Teléfono (WhatsApp)", { type: "tel", inputMode: "tel", autoComplete: "tel", required: true })}
        </div>
      </Revelar>

      <div className="sticky bottom-0 -mx-4 rounded-t-3xl border-t border-[var(--border)] bg-[var(--background)]/90 px-5 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-14px_32px_-18px_rgba(74,28,5,0.4)] backdrop-blur-md sm:mx-0">
        <div className="mb-2 flex items-end justify-between gap-3">
          <span className="text-sm text-[var(--muted-foreground)]">
            {unidades > 0 ? `${unidades} ${unidades === 1 ? "pack" : "packs"}` : "Tu pedido"}
            {elegida && subtotal > 0 && <span className="block text-xs">Incluye envío {moneyAR(elegida.precio)}</span>}
          </span>
          <span className="text-right">
            <span className="block text-xs text-[var(--muted-foreground)]">Total</span>
            <span className="inline-block text-2xl leading-none font-semibold tabular-nums" aria-live="polite">
              {moneyAR(total)}
            </span>
          </span>
        </div>
        <Button type="submit" size="lg" disabled={pending} className="h-12 w-full rounded-full text-base">
          {pending ? "Enviando..." : conTarjeta ? "Pagar con Mercado Pago" : "Confirmar pedido y mandarlo por WhatsApp"}
        </Button>
      </div>
        </div>
      </div>

      {!abierto && unidades > 0 && (
        <div className="gia-aparece fixed inset-x-0 bottom-0 z-[90] border-t border-[var(--border)] bg-[var(--background)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-14px_32px_-18px_rgba(74,28,5,0.5)] backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <span className="text-sm" aria-live="polite">
              <span className="block text-[var(--muted-foreground)]">
                {unidades} {unidades === 1 ? "pack" : "packs"}
              </span>
              <span className="text-xl font-semibold tabular-nums">{moneyAR(subtotal)}</span>
            </span>
            <Button type="button" size="lg" className="h-12 rounded-full px-10 text-base" onClick={() => setAbierto(true)}>
              Comprar
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
