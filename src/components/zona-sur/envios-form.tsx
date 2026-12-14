"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { porcentajeDeCodigo } from "@/lib/actions/codigos";
import { guardarCarrito } from "@/lib/actions/carrito";
import { crearPedidoEnvios } from "@/lib/actions/envios";
import { achicarImagen } from "@/lib/achicar-imagen";
import { medirMeta, medirPaso, visitaId } from "@/lib/medicion";
import { ENVIO_GRATIS_DESDE, NOMBRE_FORMA, conDescuento, cpEnAmba, normalizarCodigo, type FormaEnvio } from "@/lib/envios";
import { numeroDeCodigoPostal } from "@/lib/zona-sur-andreani";
import { cn } from "@/lib/utils";
import { textoSucursal, type Sucursal } from "@/lib/sucursales";
import { CarritoLateral } from "./carrito-lateral";
import { CheckoutResumen, ResumenPlegable } from "./checkout-resumen";
import { FichaPack } from "./ficha-pack";
import type { Pack } from "./pack";
import { SeccionPacks } from "./seccion-packs";
import { idPorDefecto } from "@/lib/ofertas";
import { SelectorSucursal } from "./selector-sucursal";
import { moneyAR } from "./pedido-form";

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

const PROVINCIAS = [
  "Buenos Aires", "CABA", "Catamarca", "Chaco", "Chubut", "Córdoba", "Corrientes", "Entre Ríos", "Formosa", "Jujuy", "La Pampa", "La Rioja",
  "Mendoza", "Misiones", "Neuquén", "Río Negro", "Salta", "San Juan", "San Luis", "Santa Cruz", "Santa Fe", "Santiago del Estero", "Tierra del Fuego", "Tucumán",
];
/** Datos guardados en el navegador del cliente, solo si tilda la casilla. El DNI no se guarda. */
const GUARDADOS = "gia_datos_v1";

export function EnviosPedidoForm({ config, packs, recuperado }: { config: Config; packs: Pack[]; recuperado?: Record<string, number> }) {
  const [cantidades, setCantidades] = useState<Record<string, number>>(recuperado ?? {});
  const [datos, setDatos] = useState({
    cp: "",
    calle: "",
    numero: "",
    piso: "",
    ciudad: "",
    provincia: "",
    indicaciones: "",
    dni: "",
    nombre: "",
    apellido: "",
    clienteEmail: "",
    clienteTelefono: "",
  });
  const [forma, setForma] = useState<FormaEnvio | "">("");
  // Se recuerda para qué código postal se eligió: si lo cambian, hay que volver a elegir.
  const [sucursal, setSucursal] = useState<{ cp: string; s: Sucursal } | null>(null);
  const [guardar, setGuardar] = useState(false);
  const [cupon, setCupon] = useState("");
  const [cuponError, setCuponError] = useState<string | null>(null);
  const [aplicado, setAplicado] = useState<{ codigo: string; porcentaje: number } | null>(null);
  const [buscando, setBuscando] = useState(false);
  async function aplicarCupon() {
    const codigo = normalizarCodigo(cupon);
    if (!codigo || buscando) return;
    setBuscando(true);
    setCuponError(null);
    try {
      const p = await porcentajeDeCodigo(codigo);
      if (p) {
        setAplicado({ codigo, porcentaje: p });
        setCupon("");
      } else setCuponError("Ese código no existe.");
    } catch {
      setCuponError("No pudimos revisar el código. Probá de nuevo.");
    }
    setBuscando(false);
  }
  const [pending, startTransition] = useTransition();
  const [enviado, setEnviado] = useState(false);
  // Lo que está abierto encima de la página: la ficha de un pack, el carrito o el pedido (datos, envío y pago).
  const [vista, setVista] = useState<Vista>(recuperado ? { tipo: "carrito" } : null);
  // El mail se toma cuando termina de escribirlo (al salir del campo), no letra por letra.
  const [mailListo, setMailListo] = useState("");
  const pagando = vista?.tipo === "pedido";
  useEffect(() => {
    if (!pagando || !mailListo) return;
    const items = Object.entries(cantidades)
      .filter(([, cantidad]) => cantidad > 0)
      .map(([skuId, cantidad]) => ({ skuId, cantidad }));
    if (items.length === 0) return;
    const espera = setTimeout(() => guardarCarrito(mailListo, items).catch(() => {}), 1500);
    return () => clearTimeout(espera);
  }, [pagando, mailListo, cantidades]);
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

  const poner = (campo: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const clienteNombre = `${datos.nombre.trim()} ${datos.apellido.trim()}`.trim();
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
  const porcentaje = aplicado?.porcentaje ?? 0;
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
    try {
      const previos = JSON.parse(localStorage.getItem(GUARDADOS) ?? "null");
      if (previos && !datos.nombre && !datos.clienteEmail) {
        setDatos((d) => Object.fromEntries(Object.keys(d).map((k) => [k, typeof previos[k] === "string" ? previos[k] : ""])) as typeof d);
        setGuardar(true);
        if (typeof previos.clienteEmail === "string") setMailListo(previos.clienteEmail);
      } else if (datos.clienteEmail) setMailListo(datos.clienteEmail);
    } catch {}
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
      `👋 Hola Fran! Soy ${clienteNombre}, hice un pedido:`,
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
      descuento > 0 ? `🏷️ Descuento ${aplicado?.codigo}: -${plata(descuento)}` : null,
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
    if (cupon.trim()) {
      toast.error("Tocá Aplicar para usar tu código de descuento, o borralo");
      return;
    }
    try {
      if (guardar) localStorage.setItem(GUARDADOS, JSON.stringify({ ...datos, dni: "" }));
      else localStorage.removeItem(GUARDADOS);
    } catch {}
    const items = packs.filter((p) => (cantidades[p.id] ?? 0) > 0).map((p) => ({ skuId: p.id, cantidad: cantidades[p.id] }));
    formData.set("items", JSON.stringify(items));
    formData.set("forma", formaVigente);
    formData.set("visitaId", visitaId());
    formData.set("clienteNombre", clienteNombre);
    formData.set("cupon", aplicado?.codigo ?? "");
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
        <h1 className="gia-entra text-3xl font-semibold">¡Listo, {datos.nombre.trim()}!</h1>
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

  const campo = (nombre: keyof typeof datos, etiqueta: string, extra: React.ComponentProps<"input"> = {}, ancho = "") => (
    <div className={cn("gia-co__campo", ancho)}>
      <input id={nombre} name={nombre} placeholder=" " value={datos[nombre]} onChange={poner(nombre)} {...extra} />
      <label htmlFor={nombre}>{etiqueta}</label>
    </div>
  );
  const resumen = (
    <CheckoutResumen
      packs={packs}
      cantidades={cantidades}
      cupon={{
        texto: cupon,
        escribir: (t) => {
          setCupon(t);
          setCuponError(null);
        },
        aplicar: aplicarCupon,
        sacar: () => setAplicado(null),
        buscando,
        error: cuponError,
        aplicado,
      }}
      subtotal={subtotal}
      descuento={descuento}
      envio={elegida ? cobrado(elegida.precio) : null}
      total={total}
    />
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

      <div className="gia-co" hidden={vista?.tipo !== "pedido"} role="dialog" aria-modal="true" aria-label="Finalizar el pedido">
        <header className="gia-co__barra">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/inicio/v2/logo-marron.webp" alt="Giapura" loading="lazy" />
            <button type="button" className="gia-co__bolsa" aria-label="Volver al carrito" onClick={() => setVista({ tipo: "carrito" })}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 8h14l1 13H4L5 8Z" />
                <path d="M8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        <div className="gia-co__cols">
          <div className="gia-co__datos">
            <section>
              <h2>Contacto</h2>
              {campo("clienteEmail", "Correo electrónico", {
                type: "email",
                inputMode: "email",
                autoComplete: "email",
                required: true,
                onBlur: (e) => e.target.validity.valid && setMailListo(e.target.value.trim()),
              })}
              <p className="gia-co__gris mt-2 text-xs">Si no terminás la compra, te podemos mandar un recordatorio a este mail.</p>
            </section>

            <section>
              <h2>Entrega</h2>
              <div className="gia-co__grilla">
                <div className="gia-co__campo">
                  <select id="pais" defaultValue="AR" autoComplete="country">
                    <option value="AR">Argentina</option>
                  </select>
                  <label htmlFor="pais">País / Región</label>
                </div>
                {campo("nombre", "Nombre", { autoComplete: "given-name", required: true, maxLength: 80 }, "gia-co--3")}
                {campo("apellido", "Apellido", { autoComplete: "family-name", required: true, maxLength: 80 }, "gia-co--3")}
                {campo("calle", "Calle", { autoComplete: "address-line1", required: true, maxLength: 200 }, "gia-co--4")}
                {campo("numero", "Número", { inputMode: "numeric", maxLength: 20 }, "gia-co--2")}
                {campo("piso", "Piso, departamento, etc. (opcional)", { autoComplete: "address-line2", maxLength: 100 })}
                {campo("cp", "Código postal", { inputMode: "numeric", autoComplete: "postal-code", maxLength: 8, required: true }, "gia-co--3")}
                {campo("ciudad", "Localidad", { autoComplete: "address-level2", required: true, maxLength: 100 }, "gia-co--3")}
                <div className="gia-co__campo">
                  <select id="provincia" name="provincia" value={datos.provincia} onChange={poner("provincia")} autoComplete="address-level1" required>
                    <option value="" disabled>
                      Elegí tu provincia
                    </option>
                    {PROVINCIAS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                  <label htmlFor="provincia">Provincia</label>
                </div>
                {campo("clienteTelefono", "Teléfono (WhatsApp)", { type: "tel", inputMode: "tel", autoComplete: "tel", required: true, maxLength: 60 })}
                {campo("indicaciones", "Indicaciones para la entrega (opcional)", { maxLength: 500 })}
              </div>
              <label className="gia-co__tilde">
                <input type="checkbox" checked={guardar} onChange={(e) => setGuardar(e.target.checked)} />
                Guardar mi información en este dispositivo para la próxima vez
              </label>
            </section>

            <section id="envio">
              <h3>Métodos de envío</h3>
              {!cpValido ? (
                <p className="gia-co__vacio">Ingresá tu código postal para ver los métodos de envío disponibles.</p>
              ) : (
                <div className="gia-co__caja" role="radiogroup" aria-label="Métodos de envío">
                  {opciones.map((o) => (
                    <label key={o.forma} className="gia-co__opcion">
                      <input type="radio" name="formaElegida" checked={formaVigente === o.forma} onChange={() => setForma(o.forma)} />
                      <span>
                        {NOMBRE_FORMA[o.forma]}
                        <small>
                          {o.detalle} Llega en {o.plazo}.
                        </small>
                      </span>
                      <b>
                        {envioGratis ? "GRATIS" : moneyAR(o.precio)}
                        {Math.max(tachadoDe[o.forma], o.precio) > cobrado(o.precio) && <s>{moneyAR(Math.max(tachadoDe[o.forma], o.precio))}</s>}
                      </b>
                    </label>
                  ))}
                </div>
              )}
              {formaVigente === "SUCURSAL" && (
                <div className="gia-aparece mt-4">
                  <SelectorSucursal
                    cp={numeroDeCodigoPostal(datos.cp)!}
                    elegida={sucursalElegida}
                    onElegir={(s) => setSucursal({ cp: datos.cp.trim(), s })}
                  />
                </div>
              )}
              {formaVigente && formaVigente !== "FLEX" && (
                <div className="gia-aparece mt-4">{campo("dni", "DNI de quien recibe (lo pide Andreani)", { inputMode: "numeric", required: true, maxLength: 20 })}</div>
              )}
            </section>

            <section>
              <h2 style={{ marginBottom: ".15rem" }}>Pago</h2>
              {conTarjeta ? (
                <>
                  <p className="gia-co__gris mb-3">El pago se hace de forma segura en Mercado Pago.</p>
                  <div className="gia-co__pago">
                    <div>
                      Mercado Pago <span>Crédito, débito o saldo</span>
                    </div>
                    <div className="gia-co__gris text-center">
                      Al tocar &quot;Pagar ahora&quot; te llevamos a Mercado Pago para completar la compra. Después volvés a la tienda.
                    </div>
                  </div>
                </>
              ) : (
                <div className="gia-co__pago mt-3">
                  <div>Transferencia bancaria</div>
                  <div className="space-y-3">
                    {config.cbuAlias ? (
                      <p>
                        Transferí <strong>{moneyAR(total)}</strong> a: <strong>{config.cbuAlias}</strong>
                        {config.titularCuenta && <> — {config.titularCuenta}</>}
                      </p>
                    ) : (
                      <p>Te pasamos el alias por WhatsApp apenas mandes el pedido.</p>
                    )}
                    <label className="block">
                      Comprobante de la transferencia
                      <input name="comprobante" type="file" accept="image/*" className="mt-2 block w-full" required />
                    </label>
                  </div>
                </div>
              )}
            </section>

            <section className="gia-co__abajo">
              <h2>Resumen del pedido</h2>
              {resumen}
            </section>

            <button type="submit" className="gia-co__pagar" disabled={pending || unidades === 0}>
              {pending ? "Un momento..." : conTarjeta ? "Pagar ahora" : "Confirmar pedido"}
            </button>
            <button type="button" className="gia-co__volver" onClick={() => setVista({ tipo: "carrito" })}>
              Volver al carrito
            </button>
          </div>

          <ResumenPlegable total={total}>{resumen}</ResumenPlegable>
          <aside className="gia-co__lado" aria-label="Resumen del pedido">
            <div>{resumen}</div>
          </aside>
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
