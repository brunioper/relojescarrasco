import type { MetadataRoute } from "next";
import { fetchAllSlugs, fetchBrandIndex } from "@/services/catalogue";
import { brandPath } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [products, brands] = await Promise.all([fetchAllSlugs(), fetchBrandIndex()]);

  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalogo`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/relojes-vintage`, changeFrequency: "weekly", priority: 0.8 },
    ...brands.map((b) => ({
      url: `${base}${brandPath(b.brand)}`,
      changeFrequency: "weekly" as const,
      priority: b.available > 0 ? 0.85 : 0.5,
    })),
    { url: `${base}/vende-tu-reloj`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/autenticidad-y-garantia`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/sobre-nosotros`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contacto`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/privacidad`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terminos`, changeFrequency: "yearly", priority: 0.2 },
    ...products.map((p) => ({
      url: `${base}/catalogo/${p.slug}`,
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
