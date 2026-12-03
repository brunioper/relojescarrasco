import type { Metadata } from "next";
import { SeoLanding } from "@/components/public/seo-landing";
import { fetchBrandIndex, fetchVintageWatches } from "@/services/catalogue";
import { getCatalogueRate, getPublicSettings } from "@/services/settings";
import { siteUrl } from "@/lib/site";
import { VINTAGE_AGE_YEARS } from "@/lib/product-highlights";

export const revalidate = 600;

const TITLE = "Relojes vintage en Uruguay";
const DESCRIPTION =
  "Relojes vintage originales en Montevideo: piezas de más de 30 años, revisadas una por una y con garantía por escrito. Lo ves en persona en Carrasco o te lo enviamos a todo Uruguay.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/relojes-vintage" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website" },
};

export default async function VintagePage() {
  const [settings, rate, watches, brands] = await Promise.all([
    getPublicSettings(),
    getCatalogueRate(),
    fetchVintageWatches(),
    fetchBrandIndex(),
  ]);

  return (
    <SeoLanding
      base={siteUrl(settings.siteUrl)}
      path="/relojes-vintage"
      eyebrow="Vintage · Montevideo, Uruguay"
      title={TITLE}
      intro={`Relojes de ${VINTAGE_AGE_YEARS} años o más, con su historia. Revisamos cada pieza antes de publicarla: referencia, número de serie y funcionamiento, y se entrega con garantía por escrito. Lo podés ver en persona en Carrasco o te lo enviamos a cualquier punto del país.`}
      crumb="Vintage"
      watches={watches}
      sold={[]}
      emptyText="Ahora no tenemos relojes vintage disponibles."
      sellLine="¿Tenés un reloj vintage para vender?"
      otherBrands={brands}
      rate={rate}
      showUyu={settings.showUyuConversion}
    />
  );
}
