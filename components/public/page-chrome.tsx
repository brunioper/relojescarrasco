"use client";

import { usePathname } from "next/navigation";
import { LiveClock } from "@/components/public/live-clock";
import { MovementBackdrop } from "@/components/public/movement";

/**
 * Micrografía común a todas las páginas internas (catálogo, fichas,
 * garantía, nosotros, contacto…): línea técnica con la hora de Montevideo
 * y un movimiento mecánico muy tenue de fondo. La portada tiene los suyos.
 */
export function PageChrome({ instagramUsername }: { instagramUsername: string | null }) {
  const pathname = usePathname();
  if (pathname === "/") return null;

  return (
    <>
      <MovementBackdrop className="pointer-events-none absolute -right-48 -top-24 -z-10 w-[30rem] text-foreground/[0.06] sm:-right-40 sm:w-[44rem] lg:-right-56 lg:-top-40 lg:w-[56rem]" />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 whitespace-nowrap border-b py-3 font-mono text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground sm:text-[0.7rem] sm:tracking-[0.2em]">
          <span className="inline-flex items-center gap-3">
            <span>
              <span className="hidden sm:inline">Carrasco · </span>Montevideo
            </span>
            <LiveClock className="inline-flex items-center gap-1.5 text-foreground/80" />
          </span>
          <span className="hidden tabular md:inline">34°53′ S — 56°03′ O</span>
          {instagramUsername && <span className="normal-case tracking-[0.08em]">@{instagramUsername}</span>}
        </div>
      </div>
    </>
  );
}
