import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SeoLanding } from "@/components/public/seo-landing";
import { fetchBrandIndex, fetchBrandWatches, fetchSoldByBrand } from "@/services/catalogue";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { brandDescription, brandPath, brandTitle } from "@/lib/seo";
import { siteUrl } from "@/lib/site";

export const revalidate = 600;

type Params = Promise<{ marca: string }>;

async function findBrand(slug: string) {
  const index = await fetchBrandIndex();
  return { entry: index.find((b) => b.slug === slug) ?? null, index };
}

export async function generateStaticParams() {
  return (await fetchBrandIndex()).map((b) => ({ marca: b.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { marca } = await params;
  const { entry } = await findBrand(marca);
  if (!entry) return { title: "Marca no encontrada" };
  const title = brandTitle(entry.brand);
  const description = brandDescription(entry.brand, entry.available);
  return {
    title,
    description,
    alternates: { canonical: brandPath(entry.brand) },
    openGraph: { title, description, type: "website" },
  };
}

export default async function BrandPage({ params }: { params: Params }) {
  const { marca } = await params;
  const { entry, index } = await findBrand(marca);
  if (!entry) notFound();

  const [settings, rate, watches, sold] = await Promise.all([
    getPublicSettings(),
    getCatalogueRate(),
    fetchBrandWatches(entry.brand),
    fetchSoldByBrand(entry.brand),
  ]);
  const brand = entry.brand;

  return (
    <SeoLanding
      base={siteUrl(settings.siteUrl)}
      path={brandPath(brand)}
      eyebrow={`${brand} · Montevideo, Uruguay`}
      title={brandTitle(brand)}
      intro={`Relojes ${brand} originales, usados y vintage. Cada uno se revisa antes de publicarlo: verificamos la referencia y el número de serie, y se entrega con garantía por escrito. Lo podés ver en persona en Carrasco o te lo enviamos a cualquier punto del país.`}
      crumb={brand}
      watches={watches}
      sold={sold}
      emptyText={`Ahora no tenemos relojes ${brand} disponibles.`}
      sellLine={`¿Tenés un ${brand} para vender?`}
      otherBrands={index.filter((b) => b.slug !== entry.slug)}
      rate={rate}
      showUyu={settings.showUyuConversion}
    />
  );
}
