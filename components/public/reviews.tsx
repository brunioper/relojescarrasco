import Link from "next/link";
import { ArrowUpRight, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  REVIEW_SOURCE_LABELS,
  featuredReview,
  formatRating,
  formatReviewMonth,
  reviewsSummary,
  type Review,
  type ReviewsData,
} from "@/lib/reviews";

export function ReviewStars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-gold", className)} role="img" aria-label={`${rating} de 5 estrellas`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={cn("h-4 w-4", i < Math.round(rating) ? "fill-current" : "fill-none opacity-40")}
          strokeWidth={1.5}
          aria-hidden="true"
        />
      ))}
    </span>
  );
}

function ReviewCard({ review }: { review: Review }) {
  return (
    <figure className="flex h-full flex-col justify-between gap-8 border-t border-foreground/80 pt-6">
      <div>
        <ReviewStars rating={review.rating} />
        <blockquote className="mt-4 font-serif text-2xl leading-snug text-foreground">
          “{review.text}”
        </blockquote>
      </div>
      <figcaption className="text-sm">
        <p className="font-medium text-foreground">
          {review.name}
          {review.location && <span className="font-normal text-muted-foreground"> · {review.location}</span>}
        </p>
        <p className="mt-0.5 text-muted-foreground">
          {review.watch ? `${review.watch} · ` : ""}
          <span className="font-mono text-[0.7rem] uppercase tracking-[0.08em]">
            {REVIEW_SOURCE_LABELS[review.source]} · {formatReviewMonth(review.month)}
          </span>
        </p>
      </figcaption>
    </figure>
  );
}

function GoogleLink({ url, className }: { url: string; className?: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn("inline-flex items-center gap-1 underline decoration-gold underline-offset-8 hover:text-gold-deep", className)}
    >
      Ver todas en Google
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

/** Portada: reseñas de clientes. No renderiza nada si no hay reseñas. */
export function ReviewsSection({ data, className }: { data: ReviewsData; className?: string }) {
  if (data.items.length === 0) return null;
  const { count, average } = reviewsSummary(data.items);
  const shown = data.items.slice(0, 6);

  return (
    <section id="resenas" aria-labelledby="resenas-titulo" className={cn("scroll-mt-24", className)}>
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="text-foreground">(03)</span>
              <span className="ml-3">Clientes</span>
            </p>
            <h2 id="resenas-titulo" className="mt-4 font-serif text-4xl leading-none md:text-5xl">
              Lo que dicen quienes ya compraron
            </h2>
            {average !== null && (
              <p className="mt-3 flex items-center gap-2 text-base">
                <ReviewStars rating={average} />
                <span className="font-medium">{formatRating(average)}</span>
                <span className="text-muted-foreground">· {count} reseñas</span>
              </p>
            )}
          </div>
          {data.googleUrl && <GoogleLink url={data.googleUrl} className="text-sm md:text-base" />}
        </div>

        <ul className="-mx-4 mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-10">
          {shown.map((review) => (
            <li key={review.id} className="w-[85%] shrink-0 snap-start sm:w-auto">
              <ReviewCard review={review} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Ficha: una reseña destacada y el resumen, cerca del botón de consulta. */
export function ReviewTeaser({ data, className }: { data: ReviewsData; className?: string }) {
  const review = featuredReview(data.items);
  if (!review) return null;
  const { count, average } = reviewsSummary(data.items);

  return (
    <figure className={cn("border-l-2 border-gold/60 pl-4", className)}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <ReviewStars rating={average ?? review.rating} />
        {average !== null ? (
          <Link href="/#resenas" className="underline-offset-4 hover:underline">
            <span className="font-medium">{formatRating(average)}</span>
            <span className="text-muted-foreground"> · {count} reseñas de clientes</span>
          </Link>
        ) : (
          <span className="text-muted-foreground">Reseña de un cliente</span>
        )}
      </div>
      <blockquote className="mt-2 font-serif text-base italic leading-relaxed text-foreground">
        “{review.text}”
      </blockquote>
      <figcaption className="mt-1 text-sm text-muted-foreground">
        {review.name}
        {review.location && `, ${review.location}`}
      </figcaption>
    </figure>
  );
}
