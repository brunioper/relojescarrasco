import { cn } from "@/lib/utils";

/**
 * Micrografía: detalles tipográficos mínimos inspirados en la impresión
 * de una esfera (marcas de registro, pista de minutos, índices). Son
 * decorativos: aria-hidden y sin contenido para lectores de pantalla.
 */

/** Cruz de registro "+" de 9 px. */
export function RegMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 9 9"
      className={cn("pointer-events-none absolute h-[9px] w-[9px] text-foreground/50", className)}
    >
      <path d="M4.5 0v9M0 4.5h9" stroke="currentColor" strokeWidth="0.75" />
    </svg>
  );
}

/** Cuatro cruces de registro alrededor de un elemento con position: relative. */
export function RegMarks({ offset = "-14px" }: { offset?: string }) {
  const s = { "--o": offset } as React.CSSProperties;
  return (
    <span aria-hidden="true" style={s}>
      <RegMark className="left-[var(--o)] top-[var(--o)]" />
      <RegMark className="right-[var(--o)] top-[var(--o)]" />
      <RegMark className="bottom-[var(--o)] left-[var(--o)]" />
      <RegMark className="bottom-[var(--o)] right-[var(--o)]" />
    </span>
  );
}

/** Pista de minutos con rótulos 00 · 15 · 30 · 45 · 60. */
export function MinuteTrack({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("text-foreground/35", className)}>
      <div className="minute-track" />
      <div className="mt-1.5 flex justify-between font-mono text-[0.6rem] tracking-[0.1em] text-muted-foreground">
        {["00", "15", "30", "45", "60"].map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}
