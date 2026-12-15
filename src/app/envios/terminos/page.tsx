import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { ENVIO_GRATIS_DESDE } from "@/lib/envios";
import { PaginaLegal } from "@/components/zona-sur/pagina-legal";
import { NEGOCIO } from "@/lib/negocio";

export const metadata: Metadata = { title: "Términos y condiciones | Giapura" };
export const dynamic = "force-dynamic";

export default async function TerminosPage() {
  // Si la base no responde, la pagina igual se muestra (sin el link de WhatsApp).
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" }, select: { whatsappContacto: true } }).catch(() => null);
  const numero = (config?.whatsappContacto ?? "").replace(/\D/g, "");
  const gratis = `$${ENVIO_GRATIS_DESDE.toLocaleString("es-AR")}`;

  return (
    <PaginaLegal titulo="Términos y condiciones" actualizado="15 de diciembre de 2026">
      <p>Estas son las reglas de compra en giapura.com.ar. Al hacer un pedido, las aceptás.</p>

      <p>
        <strong>Vendedor:</strong> {NEGOCIO.razonSocial} ({NEGOCIO.nombre}), CUIT {NEGOCIO.cuit}.
      </p>

      <h2>Productos y precios</h2>
      <ul>
        <li>Los precios están en pesos argentinos y se ven completos antes de pagar, con el costo del envío.</li>
        <li>Los descuentos y packs promocionales son por tiempo limitado y hasta agotar stock.</li>
        <li>Si un producto se agota o hay un error evidente de precio, te avisamos y podés elegir otro pack o pedir el reembolso.</li>
      </ul>

      <h2>Cómo comprar y pagar</h2>
      <p>
        Elegís tus packs, completás tus datos y pagás con Mercado Pago. Al terminar, se abre WhatsApp con el detalle de tu pedido para que nos lo mandes y lo preparemos.
        Los códigos de descuento se aplican sobre el valor de los packs, no sobre el envío, y algunos son de un solo uso por persona.
      </p>

      <h2>Envíos</h2>
      <ul>
        <li>Enviamos a todo el país con Andreani, a domicilio o a sucursal, y con Flex en CABA y AMBA.</li>
        <li>El costo y el plazo estimado se muestran antes de pagar. Los plazos pueden variar por el correo o por la zona.</li>
        <li>El envío es gratis en compras de packs desde {gratis}.</li>
        <li>Tenés que dar una dirección y un teléfono correctos. Si el correo no puede entregar por un dato incorrecto, coordinamos un nuevo envío.</li>
      </ul>

      <h2>Pedido dañado</h2>
      <p>
        Es muy poco común, pero si tu pedido llega roto o dañado, mandanos una foto por WhatsApp apenas lo recibís y elegís: reembolso o reenvío del producto. Si llega
        roto un solo frasco, te damos el precio con descuento para que vuelvas a comprarlo, o te devolvemos el dinero de lo dañado.
      </p>

      <h2>Botón de arrepentimiento</h2>
      <p>
        Podés arrepentirte de tu compra dentro de los 10 días corridos de recibida. Usá el botón de arrepentimiento que está al pie de la página y te respondemos por
        WhatsApp para indicarte cómo seguir.
      </p>

      <h2>Alérgenos y cuidado del producto</h2>
      <ul>
        <li>Contiene maní. Puede contener nuez pecán, sésamo, avellanas, almendras, pistachos y castañas de cajú.</li>
        <li>La pasta con cacao contiene cafeína. Evitar en niños y niñas.</li>
        <li>Guardala en un lugar fresco y seco. Si ves un poco de aceite arriba es normal: mezclá antes de usar.</li>
      </ul>

      <h2>Contacto</h2>
      <p>
        Escribinos
        {numero ? (
          <>
            {" "}
            por{" "}
            <a href={`https://wa.me/${numero}`} target="_blank" rel="noopener noreferrer">
              WhatsApp
            </a>{" "}
            o
          </>
        ) : null}{" "}
        por{" "}
        <a href="https://www.instagram.com/giapura.mani" target="_blank" rel="noopener noreferrer">
          Instagram
        </a>
        .
      </p>

      <h2>Defensa del consumidor</h2>
      <p>
        Estos términos se rigen por las leyes de la República Argentina. Podés hacer un reclamo ante la Dirección Nacional de Defensa del Consumidor en{" "}
        <a href="https://www.argentina.gob.ar/produccion/defensadelconsumidor" target="_blank" rel="noopener noreferrer">
          argentina.gob.ar/produccion/defensadelconsumidor
        </a>
        .
      </p>
    </PaginaLegal>
  );
}
