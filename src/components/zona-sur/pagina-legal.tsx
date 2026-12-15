/** Marco común de las páginas legales (privacidad y términos). */
export function PaginaLegal({ titulo, actualizado, children }: { titulo: string; actualizado: string; children: React.ReactNode }) {
  return (
    <div className="gia-zona-sur">
      <main className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
        <a href="/" className="inline-flex min-h-11 items-center rounded-full border border-[var(--border)] px-4 text-sm font-semibold">
          ← Volver a la tienda
        </a>
        <h1 className="mt-6 text-3xl leading-tight sm:text-4xl">{titulo}</h1>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">Última actualización: {actualizado}</p>
        <div className="mt-8 space-y-4 text-[15px] leading-relaxed [&_a]:underline [&_h2]:mt-10 [&_h2]:text-2xl [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
      </main>
    </div>
  );
}
