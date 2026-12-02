import { describe, expect, it } from "vitest";
import {
  featuredReview,
  formatRating,
  formatReviewMonth,
  parseReviews,
  reviewsDataSchema,
  reviewsSummary,
  type Review,
} from "@/lib/reviews";
import { wristFit } from "@/lib/product-highlights";

const review = (over: Partial<Review> = {}): Review => ({
  id: over.id ?? "a",
  name: "Martín G.",
  location: "Carrasco",
  text: "Excelente atención, el reloj llegó impecable.",
  rating: 5,
  source: "google",
  watch: "",
  month: "2026-10",
  ...over,
});

describe("reseñas", () => {
  it("lee lo guardado y descarta lo inválido sin romper", () => {
    const data = parseReviews({
      items: [review({ id: "1", month: "2026-01" }), { id: "2", name: "x" }, review({ id: "3", month: "2026-11" })],
      googleUrl: "https://g.page/r/abc",
    });
    expect(data.items.map((r) => r.id)).toEqual(["3", "1"]);
    expect(data.googleUrl).toBe("https://g.page/r/abc");
    expect(parseReviews(null)).toEqual({ items: [], googleUrl: "" });
    expect(parseReviews({ items: "no", googleUrl: "javascript:alert(1)" })).toEqual({ items: [], googleUrl: "" });
  });

  it("solo acepta links de Google", () => {
    expect(reviewsDataSchema.safeParse({ items: [], googleUrl: "https://evil.com/x" }).success).toBe(false);
    expect(reviewsDataSchema.safeParse({ items: [], googleUrl: "https://maps.app.goo.gl/xyz" }).success).toBe(true);
    expect(reviewsDataSchema.safeParse({ items: [], googleUrl: "" }).success).toBe(true);
  });

  it("muestra el promedio recién con 3 reseñas", () => {
    expect(reviewsSummary([])).toEqual({ count: 0, average: null });
    expect(reviewsSummary([review(), review({ rating: 4 })]).average).toBeNull();
    expect(reviewsSummary([review(), review({ rating: 4 }), review({ rating: 5 })])).toEqual({ count: 3, average: 4.7 });
  });

  it("formatea en castellano", () => {
    expect(formatRating(4.7)).toBe("4,7");
    expect(formatRating(5)).toBe("5,0");
    expect(formatReviewMonth("2026-11")).toBe("noviembre de 2026");
    expect(formatReviewMonth("x")).toBe("");
  });

  it("destaca en la ficha una de 5 estrellas y breve", () => {
    const long = review({ id: "long", text: "a".repeat(300), month: "2026-12" });
    const four = review({ id: "four", rating: 4, month: "2026-11" });
    const ok = review({ id: "ok", month: "2026-09" });
    expect(featuredReview([long, four, ok])?.id).toBe("ok");
    expect(featuredReview([four])?.id).toBe("four");
    expect(featuredReview([])).toBeNull();
  });
});

describe("cómo queda en la muñeca", () => {
  it("orienta según el diámetro", () => {
    expect(wristFit(34)).toMatch(/clásico/);
    expect(wristFit(36)).toMatch(/versátil/);
    expect(wristFit(40)).toMatch(/moderno/);
    expect(wristFit(42)).toMatch(/deportivo/);
    expect(wristFit(46)).toMatch(/grande/);
    expect(wristFit(null)).toBeNull();
    expect(wristFit(5)).toBeNull();
  });
});
