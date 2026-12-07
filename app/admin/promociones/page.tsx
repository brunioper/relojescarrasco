import { requireStaffPage } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { productImageUrl } from "@/lib/storage";
import { PromotionsManager, type AdminPromotion, type PickerProduct } from "@/components/admin/promotions-manager";

export const metadata = { title: "Promociones" };
export const dynamic = "force-dynamic";

export default async function PromotionsPage() {
  const ctx = await requireStaffPage();
  const supabase = await createClient();
  const isAdmin = ctx.profile.role === "admin";

  const [{ data: promos, error }, { data: products }] = await Promise.all([
    supabase
      .from("promotions")
      .select("id, name, headline, percent_off, starts_at, ends_at, applies_to_all_watches, is_active, promotion_products(product_id)")
      .order("ends_at", { ascending: false })
      .limit(100),
    supabase
      .from("products")
      .select("id, name, brand, category, listing_price_usd, product_images(storage_path, is_cover, sort_order)")
      .eq("is_published", true)
      .is("deleted_at", null)
      .in("status", ["disponible", "reservado"])
      .order("listing_price_usd", { ascending: false, nullsFirst: false })
      .limit(500),
  ]);

  const promotions: AdminPromotion[] = (promos ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    headline: p.headline,
    percent_off: p.percent_off,
    starts_at: p.starts_at,
    ends_at: p.ends_at,
    applies_to_all_watches: p.applies_to_all_watches,
    is_active: p.is_active,
    product_ids: (p.promotion_products ?? []).map((x) => x.product_id),
  }));

  const picker: PickerProduct[] = (products ?? []).map((p) => {
    const images = [...(p.product_images ?? [])].sort(
      (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order
    );
    return {
      id: p.id,
      name: p.name,
      brand: p.brand,
      category: p.category,
      price_usd: p.listing_price_usd === null ? null : Number(p.listing_price_usd),
      imageUrl: images[0] ? productImageUrl(images[0].storage_path) : null,
    };
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-2xl">Promociones</h1>
        <p className="text-sm text-muted-foreground">
          Descuentos con fecha de inicio y de fin (Navidad, fechas especiales). Mientras dura, el sitio muestra
          una barra con cuenta regresiva, el precio tachado y el precio de promoción. Al terminar desaparece sola.
        </p>
      </div>
      {error ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-5 text-sm">
          <p className="font-medium">Falta activar las promociones.</p>
          <p className="mt-1 text-muted-foreground">
            Pegá el archivo <code>supabase/produccion/promociones.sql</code> en Supabase → SQL Editor → Run
            (ver BLOQUEOS.md).
          </p>
        </div>
      ) : (
        <PromotionsManager promotions={promotions} products={picker} isAdmin={isAdmin} />
      )}
    </div>
  );
}
