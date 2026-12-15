import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PaginaLegal } from "@/components/zona-sur/pagina-legal";
import { NEGOCIO } from "@/lib/negocio";

export const metadata: Metadata = { title: "Política de privacidad | Giapura" };
export const dynamic = "force-dynamic";

export default async function PrivacidadPage() {
  // Si la base no responde, la pagina igual se muestra (sin el link de WhatsApp).
  const config = await prisma.zonaSurConfig.findUnique({ where: { id: "singleton" }, select: { whatsappContacto: true } }).catch(() => null);
  const numero = (config?.whatsappContacto ?? "").replace(/\D/g, "");

  return (
    <PaginaLegal titulo="Política de privacidad" actualizado="15 de diciembre de 2026">
      <p>
        En Giapura cuidamos tus datos. Acá te contamos qué datos pedimos cuando comprás o te suscribís en giapura.com.ar, para qué los usamos y qué podés hacer con
        ellos. Cumplimos con la Ley 25.326 de Protección de los Datos Personales.
      </p>

      <p>
        <strong>Responsable de los datos:</strong> {NEGOCIO.razonSocial} ({NEGOCIO.nombre}), CUIT {NEGOCIO.cuit}.
      </p>

      <h2>Qué datos recibimos</h2>
      <ul>
        <li>
          <strong>Cuando comprás:</strong> nombre y apellido, mail, teléfono y dirección de entrega. Si el envío es por Andreani, también el DNI de quien recibe,
          porque el correo lo exige.
        </li>
        <li>
          <strong>Cuando te suscribís:</strong> tu mail.
        </li>
        <li>
          <strong>Si empezás una compra y no la terminás:</strong> guardamos tu mail y los packs que elegiste, para mandarte hasta tres recordatorios. Cada mail
          trae un link para no recibir más.
        </li>
        <li>
          <strong>Al navegar:</strong> estadísticas de visita sin datos personales (de dónde venís y hasta qué parte de la página llegaste) y, cuando está activo,
          el píxel de Meta, que usa cookies para medir nuestros anuncios.
        </li>
      </ul>
      <p>Los datos de tu tarjeta no pasan por nuestro sitio: el pago se hace en Mercado Pago y nosotros no los vemos ni los guardamos.</p>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Procesar, preparar y entregar tu pedido, y avisarte cómo va.</li>
        <li>Atenderte si tenés una consulta o un reclamo.</li>
        <li>Mandarte los recordatorios de un pedido sin terminar y, si te suscribiste, nuestras novedades.</li>
        <li>Medir y mejorar nuestra publicidad y nuestra página.</li>
      </ul>

      <h2>Con quién los compartimos</h2>
      <ul>
        <li>Mercado Pago, para cobrar.</li>
        <li>Andreani y los servicios de entrega, con tu nombre, dirección, teléfono y, si corresponde, DNI.</li>
        <li>Proveedores que nos prestan servicios, como el alojamiento del sitio y el envío de mails.</li>
        <li>Meta, datos de compra y de navegación para medir anuncios, cuando el píxel está activo.</li>
      </ul>
      <p>No vendemos tus datos.</p>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        El tiempo necesario para atender tu pedido y cumplir obligaciones comerciales e impositivas. Los datos de suscripción y de recordatorios, hasta que pidas la
        baja.
      </p>

      <h2>Tus derechos</h2>
      <p>
        Podés pedirnos acceder a tus datos, corregirlos, actualizarlos o que los eliminemos. Escribinos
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
        </a>{" "}
        y lo resolvemos. Para dejar de recibir mails, usá el link que está al pie de cada uno.
      </p>
      <p>
        La Agencia de Acceso a la Información Pública, como órgano de control de la Ley 25.326, atiende las denuncias y reclamos de quienes consideren afectados sus
        derechos por el incumplimiento de las normas sobre protección de datos personales.
      </p>

      <h2>Cookies</h2>
      <p>
        Usamos cookies y tecnologías similares para que la página funcione y para medir la publicidad. Podés bloquearlas desde la configuración de tu navegador;
        algunas partes de la página podrían no funcionar igual.
      </p>

      <h2>Cambios</h2>
      <p>Si cambiamos esta política, publicamos la nueva versión acá, con su fecha.</p>
    </PaginaLegal>
  );
}
