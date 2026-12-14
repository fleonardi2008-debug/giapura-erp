"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { porcentajeDeCodigo } from "@/lib/actions/codigos";
import { crearPedidoEnvios } from "@/lib/actions/envios";
import { achicarImagen } from "@/lib/achicar-imagen";
import { medirMeta, medirPaso, visitaId } from "@/lib/medicion";
import { ENVIO_GRATIS_DESDE, NOMBRE_FORMA, conDescuento, cpEnAmba, normalizarCodigo, type FormaEnvio } from "@/lib/envios";
import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";
import { cn } from "@/lib/utils";
import { textoSucursal, type Sucursal } from "@/lib/sucursales";
import { CarritoLateral } from "./carrito-lateral";
import { FichaPack } from "./ficha-pack";
import type { Pack } from "./pack";
import { SeccionPacks } from "./seccion-packs";
import { idPorDefecto } from "@/lib/ofertas";
import { SelectorSucursal } from "./selector-sucursal";
import { BOTON_CANTIDAD, CAMPO, Paso, Revelar, TarjetaOpcion, moneyAR } from "./pedido-form";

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

type Vista = null | { tipo: "pack"; id: string } | { tipo: "carrito" } | { tipo: "pedido" };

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
  const [cupon, setCupon] = useState("");
  // Lo que contestó el servidor para el último código consultado.
  const [consulta, setConsulta] = useState<{ codigo: string; porcentaje: number | null } | null>(null);
  const codigo = normalizarCodigo(cupon);
  const porcentaje = consulta?.codigo === codigo ? consulta.porcentaje : undefined;
  useEffect(() => {
    if (!codigo) return;
    let vigente = true;
    const id = setTimeout(async () => {
      try {
        const p = await porcentajeDeCodigo(codigo);
        if (vigente) setConsulta({ codigo, porcentaje: p });
      } catch {}
    }, 400);
    return () => {
      vigente = false;
      clearTimeout(id);
    };
  }, [codigo]);
  const [pending, startTransition] = useTransition();
  const [enviado, setEnviado] = useState(false);
  // Lo que está abierto encima de la página: la ficha de un pack, el carrito o el pedido (datos, envío y pago).
  const [vista, setVista] = useState<Vista>(null);
  const hayVista = vista !== null;

  useEffect(() => {
    if (!hayVista) return;
    document.body.style.overflow = "hidden";
    // El botón "atrás" del celular cierra lo abierto en lugar de salir de la página.
    history.pushState({ abierto: true }, "");
    const cerrar = () => setVista(null);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && history.back();
    window.addEventListener("popstate", cerrar);
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("popstate", cerrar);
      window.removeEventListener("keydown", tecla);
    };
  }, [hayVista]);
  const cerrarVista = () => history.back();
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
  const subtotal = packs.reduce((a, p) => a + (cantidades[p.id] ?? 0) * p.precio, 0);
  const envioGratis = subtotal >= ENVIO_GRATIS_DESDE;
  const descuento = porcentaje ? packs.reduce((a, p) => a + (cantidades[p.id] ?? 0) * (p.precio - conDescuento(p.precio, porcentaje)), 0) : 0;
  const cobrado = (precio: number) => (envioGratis ? 0 : precio);
  const elegida = opciones.find((o) => o.forma === formaVigente);
  const sucursalElegida = sucursal && sucursal.cp === datos.cp.trim() ? sucursal.s : null;

  const unidades = Object.values(cantidades).reduce((a, c) => a + c, 0);
  const total = subtotal - descuento + (elegida && subtotal > 0 ? cobrado(elegida.precio) : 0);

  function cambiar(id: string, delta: number) {
    setCantidades((c) => ({ ...c, [id]: Math.max(0, (c[id] ?? 0) + delta) }));
    const p = packs.find((x) => x.id === id);
    if (p && delta > 0) {
      medirMeta("AddToCart", [{ id, cantidad: delta, precio: p.precio }]);
      medirPaso("carrito");
    }
  }
  // Al agregar desde la página o desde la ficha se abre el carrito, como en la tienda original.
  function agregar(id: string, cantidad: number) {
    cambiar(id, cantidad);
    setVista({ tipo: "carrito" });
  }
  function verPack(id: string) {
    setVista({ tipo: "pack", id });
    const p = packs.find((x) => x.id === id);
    if (p) medirMeta("ViewContent", [{ id, cantidad: 1, precio: p.precio }]);
    medirPaso("pack");
  }
  const enCarrito = () => packs.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ id: p.id, cantidad: cantidades[p.id], precio: p.precio }));
  function irAPagar() {
    setVista({ tipo: "pedido" });
    medirMeta("InitiateCheckout", enCarrito());
    medirPaso("pago");
  }
  const packAbierto = vista?.tipo === "pack" ? packs.find((p) => p.id === vista.id) : undefined;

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
      `📦 Envío: ${formaVigente ? NOMBRE_FORMA[formaVigente] : ""}${elegida ? ` (${envioGratis ? "gratis" : plata(elegida.precio)})` : ""}`,
      formaVigente === "SUCURSAL" && sucursalElegida ? `🏤 ${textoSucursal(sucursalElegida)}` : null,
      `📍 Dirección: ${calle}`,
      datos.piso.trim() ? `🏢 Piso/Depto: ${datos.piso.trim()}` : null,
      `🏙️ Localidad: ${[datos.ciudad.trim(), datos.provincia.trim()].filter(Boolean).join(", ")}`,
      `📮 Código postal: ${datos.cp.trim()}`,
      datos.indicaciones.trim() ? `📝 Indicaciones: ${datos.indicaciones.trim()}` : null,
      formaVigente && formaVigente !== "FLEX" ? `🪪 DNI: ${datos.dni.trim()}` : null,
      "",
      descuento > 0 ? `🏷️ Descuento ${codigo}: -${plata(descuento)}` : null,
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
    formData.set("visitaId", visitaId());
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
        if (res && "pedidoId" in res) medirMeta("Purchase", enCarrito(), total, res.pedidoId);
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
    <form action={enviar} id="gia-productos" className="scroll-mt-4">
      <SeccionPacks
        packs={packs}
        cantidades={cantidades}
        onCambiar={cambiar}
        onAgregar={agregar}
        onVer={verPack}
      />

      {packAbierto && (
        <FichaPack
          key={packAbierto.frascos}
          pack={packAbierto}
          otros={packs.filter((p) => p.frascos !== packAbierto.frascos && p.id === idPorDefecto(p.frascos))}
          whatsapp={config.whatsappContacto}
          onAgregar={agregar}
          onVer={verPack}
          onCerrar={cerrarVista}
        />
      )}
      {vista?.tipo === "carrito" && (
        <CarritoLateral
          packs={packs}
          cantidades={cantidades}
          onCambiar={cambiar}
          onCerrar={cerrarVista}
          onPagar={irAPagar}
        />
      )}

      <div
        className={cn(vista?.tipo === "pedido" ? "fixed inset-0 z-[100] overflow-y-auto bg-[var(--background)]" : "hidden")}
        role="dialog"
        aria-modal="true"
        aria-label="Tu pedido"
      >
        <div className="mx-auto max-w-2xl space-y-8 px-4 pt-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-3xl">Tu pedido</h2>
            <Button type="button" variant="outline" className="h-11 rounded-full px-4" onClick={cerrarVista}>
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
                  {Math.max(tachadoDe[o.forma], o.precio) > cobrado(o.precio) && (
                    <span className="font-normal text-[var(--muted-foreground)] line-through">{moneyAR(Math.max(tachadoDe[o.forma], o.precio))}</span>
                  )}
                  <span>{envioGratis ? "Gratis" : moneyAR(o.precio)}</span>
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
        <div className="space-y-2">
          <Label htmlFor="cupon">Código de descuento (opcional)</Label>
          <Input id="cupon" name="cupon" className={CAMPO} value={cupon} onChange={(e) => setCupon(e.target.value)} autoCapitalize="characters" autoComplete="off" maxLength={20} />
          {codigo !== "" && porcentaje !== undefined && (
            <p className="text-sm font-semibold" aria-live="polite">
              {porcentaje ? `${porcentaje}% de descuento aplicado: −${moneyAR(descuento)}` : "Ese código no existe."}
            </p>
          )}
        </div>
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
            {elegida && subtotal > 0 && <span className="block text-xs">{envioGratis ? "Envío gratis" : `Incluye envío ${moneyAR(elegida.precio)}`}</span>}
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

      {!hayVista && unidades > 0 && (
        <div className="gia-aparece fixed inset-x-0 bottom-0 z-[90] border-t border-[var(--border)] bg-[var(--background)]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-14px_32px_-18px_rgba(74,28,5,0.5)] backdrop-blur-md">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            <span className="text-sm" aria-live="polite">
              <span className="block text-[var(--muted-foreground)]">
                {unidades} {unidades === 1 ? "pack" : "packs"}
              </span>
              <span className="text-xl font-semibold tabular-nums">{moneyAR(subtotal)}</span>
            </span>
            <Button type="button" size="lg" className="h-12 rounded-full px-10 text-base" onClick={() => setVista({ tipo: "carrito" })}>
              Ver carrito
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
