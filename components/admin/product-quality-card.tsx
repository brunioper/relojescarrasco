import Link from "next/link";
import { ClipboardCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { productIssues, type QualityProduct } from "@/lib/product-quality";
import { FixProductTextsButton } from "@/components/admin/fix-product-texts-button";

/**
 * Panel → Productos: fichas a la venta con algo que le resta confianza o
 * ventas. Lo que es solo texto se corrige con un clic; el resto lleva a la ficha.
 */
export async function ProductQualityCard() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("products")
    .select("id, name, brand, model, slug, category, public_description, diameter_mm, is_published, status, product_images(id)")
    .is("deleted_at", null)
    .in("status", ["disponible", "reservado"])
    .order("created_at", { ascending: false })
    .limit(300);

  const rows = (data ?? [])
    .map((p) => {
      const product: QualityProduct = {
        name: p.name,
        brand: p.brand,
        model: p.model,
        slug: p.slug,
        category: p.category,
        public_description: p.public_description,
        diameter_mm: p.diameter_mm,
        photoCount: Array.isArray(p.product_images) ? p.product_images.length : 0,
      };
      return { id: p.id, product, published: p.is_published, issues: productIssues(product) };
    })
    .filter((row) => row.issues.length > 0);

  if (rows.length === 0) return null;

  // Primero lo que se ve mal (marca, título, link), después lo que falta.
  const weight = (row: (typeof rows)[number]) => (row.issues.some((i) => i.autoFix) ? 0 : 1);
  rows.sort((a, b) => weight(a) - weight(b));

  return (
    <details className="group rounded-xl border bg-amber-50/60 p-4" open={rows.some((r) => r.issues.some((i) => i.autoFix))}>
      <summary className="flex cursor-pointer list-none items-center gap-2 font-medium">
        <ClipboardCheck className="h-4 w-4 text-amber-800" aria-hidden="true" />
        Revisar fichas ({rows.length})
        <span className="text-sm font-normal text-muted-foreground">
          · detalles que hacen perder ventas en relojes publicados o disponibles
        </span>
      </summary>
      <ul className="mt-4 divide-y rounded-lg border bg-background">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0 text-sm">
              <Link href={`/admin/productos/${row.id}`} className="font-medium hover:underline">
                {row.product.name}
              </Link>
              {!row.published && <span className="ml-2 text-xs text-muted-foreground">(no publicado)</span>}
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">
                {row.issues.map((issue) => (
                  <li key={issue.code}>{issue.label}</li>
                ))}
              </ul>
            </div>
            <div className="flex shrink-0 gap-2">
              {row.issues.some((i) => i.autoFix) && (
                <FixProductTextsButton
                  productId={row.id}
                  changesLink={row.issues.some((i) => i.code === "link")}
                  published={row.published}
                />
              )}
            </div>
          </li>
        ))}
      </ul>
    </details>
  );
}
