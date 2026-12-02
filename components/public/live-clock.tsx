"use client";

import * as React from "react";

/**
 * Reloj analógico mínimo con la hora real de Montevideo (micrografía del
 * encabezado). Antes de montar no muestra hora, así el HTML del servidor y
 * el del navegador coinciden.
 */
function montevideoTime(): { h: number; m: number; s: number; label: string } {
  const parts = new Intl.DateTimeFormat("es-UY", {
    timeZone: "America/Montevideo",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const h = get("hour") % 24;
  const m = get("minute");
  const s = get("second");
  return { h, m, s, label: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` };
}

export function LiveClock({ className }: { className?: string }) {
  const [time, setTime] = React.useState<ReturnType<typeof montevideoTime> | null>(null);

  React.useEffect(() => {
    setTime(montevideoTime());
    const id = window.setInterval(() => setTime(montevideoTime()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const hourDeg = time ? (time.h % 12) * 30 + time.m * 0.5 : 300;
  const minuteDeg = time ? time.m * 6 + time.s * 0.1 : 60;
  const secondDeg = time ? time.s * 6 : 0;

  return (
    <span className={className} aria-label={time ? `Hora en Montevideo: ${time.label}` : undefined}>
      <svg viewBox="0 0 20 20" aria-hidden="true" className="h-3.5 w-3.5" fill="none" stroke="currentColor">
        <circle cx="10" cy="10" r="9" strokeWidth="1" />
        <line x1="10" y1="10" x2="10" y2="5.5" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${hourDeg} 10 10)`} />
        <line x1="10" y1="10" x2="10" y2="3" strokeWidth="1" strokeLinecap="round" transform={`rotate(${minuteDeg} 10 10)`} />
        <line x1="10" y1="11.5" x2="10" y2="2.5" strokeWidth="0.5" className="text-gold" stroke="currentColor" transform={`rotate(${secondDeg} 10 10)`} />
      </svg>
      <span className="tabular">{time ? time.label : "--:--"}</span>
    </span>
  );
}
