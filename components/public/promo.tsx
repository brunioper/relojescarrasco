"use client";

import * as React from "react";
import Link from "next/link";
import { CataloguePrice } from "@/components/products/catalogue-price";
import { formatUsd } from "@/lib/formatting/currency";
import { formatCountdown, isPromoRunning, promoFor, type ActivePromotion, type PromoProduct } from "@/lib/promo";
import { cn } from "@/lib/utils";

/**
 * Promoción vigente en todo el sitio público.
 *
 * El servidor pasa la promoción y su hora; el navegador la prende o la
 * apaga sola al llegar el inicio o el fin (aunque la página esté en
 * caché). La cuenta regresiva es real: usa la fecha de fin cargada.
 */

type PromoState = { promo: ActivePromotion | null; now: number; running: boolean };

const PromoContext = React.createContext<PromoState>({ promo: null, now: 0, running: false });

export function PromoProvider({
  promo,
  serverNow,
  children,
}: {
  promo: ActivePromotion | null;
  serverNow: number;
  children: React.ReactNode;
}) {
  const [now, setNow] = React.useState(serverNow);

  // Al abrir la página: la hora real del visitante (la del servidor puede venir de caché).
  React.useEffect(() => setNow(Date.now()), []);

  // Despierta justo al empezar o terminar la promoción.
  React.useEffect(() => {
    if (!promo) return;
    const t = Date.now();
    const next = [Date.parse(promo.startsAt), Date.parse(promo.endsAt)].filter((x) => x > t);
    if (next.length === 0) return;
    const wait = Math.min(...next) - t + 250;
    if (wait > 2_147_000_000) return;
    const id = window.setTimeout(() => setNow(Date.now()), wait);
    return () => window.clearTimeout(id);
  }, [promo, now]);

  const value = React.useMemo(() => ({ promo, now, running: isPromoRunning(promo, now) }), [promo, now]);
  return <PromoContext.Provider value={value}>{children}</PromoContext.Provider>;
}

export const usePromo = () => React.useContext(PromoContext);

/** Reloj que avanza cada segundo hasta `target`. */
function useTicker(target: number, serverNow: number): number {
  const [now, setNow] = React.useState(serverNow);
  React.useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [target]);
  return Math.max(0, target - now);
}

export function Countdown({ to, className }: { to: string; className?: string }) {
  const { now } = usePromo();
  const left = useTicker(Date.parse(to), now);
  return (
    <span className={cn("tabular", className)} suppressHydrationWarning>
      {formatCountdown(left)}
    </span>
  );
}

/** Barra fina arriba de todo: nombre, descuento y cuenta regresiva. */
export function PromoBar() {
  const { promo, running } = usePromo();
  if (!promo) return null;
  const scope = promo.appliesToAllWatches ? "en todos los relojes" : "en relojes seleccionados";

  return (
    <Link
      href={running ? "/catalogo?promo=1" : "/catalogo"}
      className="shine group relative block bg-foreground text-background"
    >
      <span className="mx-auto flex max-w-7xl items-center justify-center gap-x-3 px-4 py-2 font-mono text-[0.62rem] uppercase tracking-[0.16em] sm:text-[0.7rem]">
        <span className="live-dot h-1.5 w-1.5 shrink-0 bg-gold" aria-hidden="true" />
        <span className="truncate">
          <span className="text-gold">{promo.name}</span>
          <span className="hidden sm:inline"> · {promo.headline || `${promo.percentOff}% off ${scope}`}</span>
          <span className="sm:hidden"> · −{promo.percentOff}%</span>
        </span>
        <span className="shrink-0 text-background/60">{running ? "Termina en" : "Empieza en"}</span>
        <Countdown to={running ? promo.endsAt : promo.startsAt} className="shrink-0 text-background" />
        <span className="hidden shrink-0 transition-transform group-hover:translate-x-0.5 sm:inline" aria-hidden="true">
          →
        </span>
      </span>
    </Link>
  );
}

/** Etiqueta "−10%" sobre la foto de la tarjeta. */
export function PromoBadge({ product, className }: { product: PromoProduct; className?: string }) {
  const { promo, now } = usePromo();
  const deal = promoFor(promo, product, now);
  if (!deal) return null;
  // El brillo (.shine) fija position: relative; por eso la posición va en un contenedor aparte.
  return (
    <span className={cn("absolute right-2.5 top-2.5 z-10", className)}>
      <span className="shine block bg-foreground px-2 py-1 font-mono text-[0.68rem] font-medium tracking-[0.08em] text-gold shadow-[0_2px_10px_rgba(0,0,0,0.18)]">
        −{deal.percentOff}%
      </span>
    </span>
  );
}

/** Precio de tarjeta, slider o barra fija: tachado + precio promo cuando corresponde. */
export function PromoPrice({
  product,
  catalogueRate,
  showUyu,
  size = "md",
  className,
}: {
  product: PromoProduct;
  catalogueRate: number | null;
  showUyu: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const { promo, now } = usePromo();
  const deal = promoFor(promo, product, now);
  if (product.price_usd === null) return null;
  if (!deal) {
    return <CataloguePrice priceUsd={product.price_usd} catalogueRate={catalogueRate} showUyu={showUyu} size={size} className={className} />;
  }
  return (
    <div className={className}>
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
        <span className="line-through decoration-foreground/40">{formatUsd(deal.list)}</span>
        <span className="ml-2 text-gold-deep">{deal.name}</span>
      </p>
      <CataloguePrice priceUsd={deal.price} catalogueRate={catalogueRate} showUyu={showUyu} size={size} className="tabular" />
    </div>
  );
}

/** Bloque grande de la ficha: precio, ahorro, cuenta regresiva y validez. */
export function PromoPriceBlock({
  product,
  catalogueRate,
  showUyu,
  children,
}: {
  product: PromoProduct;
  catalogueRate: number | null;
  showUyu: boolean;
  /** Lo que se muestra sin promoción (el precio de siempre). */
  children: React.ReactNode;
}) {
  const { promo, now } = usePromo();
  const deal = promoFor(promo, product, now);
  if (!deal) return <>{children}</>;
  const until = new Date(deal.endsAt).toLocaleString("es-UY", {
    timeZone: "America/Montevideo",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="relative overflow-hidden border border-gold/50 bg-gradient-to-br from-gold/10 via-background to-background p-4">
      <p className="flex items-center gap-2 font-mono text-[0.68rem] uppercase tracking-[0.16em]">
        <span className="shine bg-foreground px-2 py-0.5 text-gold">−{deal.percentOff}%</span>
        <span className="text-gold-deep">Precio {deal.name}</span>
      </p>
      <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <CataloguePrice priceUsd={deal.price} catalogueRate={catalogueRate} showUyu={showUyu} size="lg" className="tabular" />
        <span className="text-base text-muted-foreground line-through decoration-foreground/40 tabular">{formatUsd(deal.list)}</span>
      </div>
      <p className="mt-1 text-sm font-medium text-gold-deep">Ahorrás {formatUsd(deal.savings)}</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-2 border-t border-gold/30 pt-3 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-muted-foreground">
        <span className="live-dot h-1.5 w-1.5 bg-gold" aria-hidden="true" />
        Termina en
        <Countdown to={deal.endsAt} className="text-sm font-medium tracking-[0.06em] text-foreground" />
      </p>
      <p className="mt-1 text-xs text-muted-foreground">Precio válido hasta el {until} (hora de Uruguay).</p>
    </div>
  );
}

/** Precio como texto (diálogo de consulta). */
export function usePromoPriceLabel(product: PromoProduct): string | null {
  const { promo, now } = usePromo();
  if (product.price_usd === null) return null;
  const deal = promoFor(promo, product, now);
  return deal ? `${formatUsd(deal.price)} · ${deal.name}` : formatUsd(product.price_usd);
}
