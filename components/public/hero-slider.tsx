"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Pause, Play } from "lucide-react";
import { RegMarks } from "@/components/public/micro";
import { cn } from "@/lib/utils";
import { PromoBadge, PromoPrice } from "@/components/public/promo";
import type { PromoProduct } from "@/lib/promo";

export type HeroSlide = {
  slug: string;
  brand: string;
  name: string;
  imageUrl: string;
  alt: string;
  priceLabel: string;
  /** Para el precio de promoción, si hay una vigente. */
  promoProduct: PromoProduct;
  /** Año, caja y movimiento (ficha técnica del celular). */
  specs: [string, string][];
  /** "Vintage, de 1960 · 36 mm · Acero" (compu). */
  highlights: string;
};

const INTERVAL_MS = 5500;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Destacados de la portada: pasan solos cada 5,5 s, con barra de progreso.
 * Se frena al pasar el mouse, al enfocar con teclado, con el botón de pausa
 * o con "reducir movimiento". En el celular se puede deslizar con el dedo.
 * Las fotos se apilan en la misma celda: la altura no salta entre relojes.
 */
export function HeroSlider({
  slides,
  layout,
  className,
}: {
  slides: HeroSlide[];
  layout: "mobile" | "desktop";
  className?: string;
}) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  const touchX = React.useRef<number | null>(null);
  const count = slides.length;
  const running = count > 1 && !paused && !hovered && !reduced;

  React.useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  React.useEffect(() => {
    if (!running) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [running, index, count]);

  if (count === 0) return null;
  const go = (i: number) => setIndex((i + count) % count);

  const controls =
    count > 1 ? (
      <div className="mt-3 flex items-center gap-3 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground">
        <span className="tabular text-foreground">{pad(index + 1)}</span>
        <div className="flex flex-1 gap-1.5">
          {slides.map((s, i) => (
            <button
              key={s.slug}
              type="button"
              onClick={() => {
                go(i);
                setPaused(true);
              }}
              aria-label={`Ver destacado ${i + 1} de ${count}: ${s.name}`}
              aria-current={i === index ? "true" : undefined}
              className="group/bar relative h-6 flex-1 cursor-pointer"
            >
              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-foreground/15" />
              <span
                key={i === index ? `on-${index}` : "off"}
                className={cn(
                  "absolute inset-x-0 top-1/2 h-px origin-left -translate-y-1/2 bg-foreground",
                  i < index && "scale-x-100",
                  i > index && "scale-x-0",
                  i === index && (running ? "hero-progress" : "scale-x-100")
                )}
                style={i === index && running ? { animationDuration: `${INTERVAL_MS}ms` } : undefined}
              />
            </button>
          ))}
        </div>
        <span className="tabular">{pad(count)}</span>
        {!reduced && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Reanudar destacados" : "Pausar destacados"}
            className="-mr-2 flex h-8 w-8 items-center justify-center text-foreground/70 hover:text-foreground"
          >
            {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        )}
      </div>
    ) : null;

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Relojes destacados"
      className={className}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setHovered(true)}
      onBlurCapture={() => setHovered(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        const end = e.changedTouches[0]?.clientX;
        if (start === null || end === undefined || Math.abs(end - start) < 40) return;
        go(index + (end < start ? 1 : -1));
        setPaused(true);
      }}
    >
      <div className="grid">
        {slides.map((s, i) => {
          const active = i === index;
          return (
            <div
              key={s.slug}
              role="group"
              aria-roledescription="destacado"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={!active}
              inert={!active}
              className={cn(
                "[grid-area:1/1] transition-opacity duration-700 ease-out",
                active ? "opacity-100" : "pointer-events-none opacity-0"
              )}
            >
              {layout === "mobile" ? <MobileSlide slide={s} n={i + 1} priority={i === 0} /> : <DesktopSlide slide={s} n={i + 1} priority={i === 0} />}
            </div>
          );
        })}
      </div>
      {controls}
    </div>
  );
}

/** Celular: ficha técnica (datos a la izquierda, foto a la derecha). */
function MobileSlide({ slide, n, priority }: { slide: HeroSlide; n: number; priority: boolean }) {
  return (
    <Link
      href={`/catalogo/${slide.slug}`}
      className="group relative grid h-full grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-4 focus-visible:outline-none"
    >
      <div className="flex min-w-0 flex-col border-t border-foreground pt-2">
        <p className="flex justify-between font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">
          <span>Fig. {pad(n)}</span>
          <span>Destacado</span>
        </p>
        <p className="mt-3 font-mono text-[0.6rem] uppercase tracking-[0.16em] text-muted-foreground">{slide.brand}</p>
        <p className="mt-1 text-[1.05rem] font-medium leading-[1.15] tracking-[-0.02em]">{slide.name}</p>
        {slide.specs.length > 0 && (
          <dl className="mt-3 space-y-1 font-mono text-[0.6rem] uppercase tracking-[0.08em]">
            {slide.specs.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 border-b border-dashed border-foreground/15 pb-1">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="truncate text-foreground">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-auto pt-3">
          <p className="font-mono text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">Precio</p>
          <PromoPrice product={slide.promoProduct} catalogueRate={null} showUyu={false} size="md" className="tabular" />
          <p className="mt-1 inline-flex items-center gap-1 text-xs underline decoration-gold underline-offset-4">
            Ver reloj <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </p>
        </div>
      </div>
      <div className="relative">
        <RegMarks offset="-8px" />
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          <Image src={slide.imageUrl} alt={slide.alt} fill priority={priority} sizes="60vw" className="object-cover" />
          <PromoBadge product={slide.promoProduct} />
        </div>
      </div>
    </Link>
  );
}

/** Compu: foto grande con pie de figura. */
function DesktopSlide({ slide, n, priority }: { slide: HeroSlide; n: number; priority: boolean }) {
  return (
    <Link href={`/catalogo/${slide.slug}`} className="group relative block focus-visible:outline-none">
      <div className="relative">
        <RegMarks />
        <div className="relative aspect-[4/5] overflow-hidden bg-muted">
          <div className="scroll-drift absolute inset-[-6%]">
            <Image
              src={slide.imageUrl}
              alt={slide.alt}
              fill
              priority={priority}
              sizes="40vw"
              className="object-cover transition-transform duration-[1200ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:scale-[1.03]"
            />
          </div>
          <PromoBadge product={slide.promoProduct} className="right-4 top-4" />
        </div>
      </div>
      <div className="mt-3 flex items-start justify-between gap-6 border-t pt-3">
        <div className="min-w-0">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-muted-foreground">
            Fig. {pad(n)} — Destacado · {slide.brand}
          </p>
          <p className="mt-1 font-serif text-2xl leading-tight">{slide.name}</p>
          {slide.highlights && (
            <p className="mt-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-muted-foreground">{slide.highlights}</p>
          )}
        </div>
        <PromoPrice product={slide.promoProduct} catalogueRate={null} showUyu={false} size="md" className="shrink-0 text-right tabular" />
      </div>
    </Link>
  );
}
