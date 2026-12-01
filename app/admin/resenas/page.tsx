import { requireAdminPage } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ReviewsManager } from "@/components/admin/reviews-manager";
import { REVIEWS_SETTING_KEY, parseReviews } from "@/lib/reviews";
import { getPublicReviews } from "@/services/reviews";

export const metadata = { title: "Reseñas" };
export const dynamic = "force-dynamic";

export default async function ReviewsPage() {
  await requireAdminPage();
  const supabase = await createClient();
  const { data } = await supabase
    .from("application_settings")
    .select("value")
    .eq("key", REVIEWS_SETTING_KEY)
    .maybeSingle();
  const saved = parseReviews(data?.value);

  // Si hay reseñas guardadas pero el sitio no las ve, falta el SQL de reseñas.
  const visible = await getPublicReviews();
  const needsSql = saved.items.length > 0 && visible.items.length === 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl">Reseñas</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Las reseñas de clientes se muestran en la portada y en cada ficha. Copiá reseñas reales
          (de Google, Instagram o WhatsApp) y pedile permiso al cliente para publicar su nombre.
          Todo lo que guardes acá se ve en el sitio.
        </p>
      </div>

      {needsSql && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Tus reseñas están guardadas pero todavía no se ven en el sitio. Falta pegar el SQL de
          reseñas en Supabase (BLOQUEOS.md, sección «Reseñas en el sitio»). Son 30 segundos.
        </div>
      )}

      <ReviewsManager initial={saved} />
    </div>
  );
}
