/**
 * Envío de mails con Resend (https://resend.com). La clave (RESEND_API_KEY) se carga en Vercel; sin ella no se manda nada.
 * El dominio del remitente tiene que estar verificado en Resend.
 */
const API = "https://api.resend.com/emails";
const REMITENTE = "Fran de Giapura <hola@giapura.com.ar>";

export function mailActivo() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

async function resend(ruta: string, cuerpo?: unknown, clave?: string) {
  const res = await fetch(`${API}${ruta}`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
      "Content-Type": "application/json",
      ...(clave ? { "Idempotency-Key": clave } : {}),
    },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (!res.ok) throw new Error(`Resend respondió ${res.status}: ${await res.text().catch(() => "")}`);
  return (await res.json()) as { id: string };
}

/** Manda un mail, o lo deja programado si tiene `cuando` (hasta 30 días). Devuelve su número para poder cancelarlo. */
export async function enviarMail(m: {
  para: string;
  asunto: string;
  html: string;
  texto: string;
  cuando?: Date;
  responderA?: string | null;
  baja?: string;
  clave?: string;
}): Promise<string> {
  const { id } = await resend(
    "",
    {
      from: REMITENTE,
      to: [m.para],
      subject: m.asunto,
      html: m.html,
      text: m.texto,
      ...(m.cuando ? { scheduled_at: m.cuando.toISOString() } : {}),
      ...(m.responderA ? { reply_to: m.responderA } : {}),
      ...(m.baja ? { headers: { "List-Unsubscribe": `<${m.baja}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
    },
    m.clave
  );
  return id;
}

/** Cancela un mail programado. Si ya salió, Resend responde con error y no pasa nada. */
export async function cancelarMail(id: string) {
  try {
    await resend(`/${encodeURIComponent(id)}/cancel`);
  } catch (error) {
    console.warn("No se pudo cancelar el mail programado", id, error);
  }
}
