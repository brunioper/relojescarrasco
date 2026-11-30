import Link from "next/link";
import { BellRing, Instagram, MessageCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { MESSAGE_TEMPLATES, firstName, renderTemplate, whatsappUrl } from "@/lib/crm";
import { formatUsd } from "@/lib/formatting/currency";
import { instagramDmUrl } from "@/lib/inquiry";
import { wishesForProduct } from "@/services/crm";
import { CopyButton, WishStatusButtons } from "@/components/admin/crm/crm-controls";

const ARRIVAL = MESSAGE_TEMPLATES.find((t) => t.id === "llego")!;

/**
 * En la ficha del producto (panel): quién pidió que le avisen cuando
 * llegara algo así, con el mensaje listo para mandar.
 */
export async function ProductWishesCard({
  product,
  productUrl,
}: {
  product: {
    id: string;
    name: string;
    brand: string;
    model: string | null;
    reference_number: string | null;
    listing_price_usd: number | null;
    is_published: boolean;
  };
  productUrl: string | null;
}) {
  const supabase = await createClient();
  const matches = await wishesForProduct(supabase, product);
  if (matches.length === 0) return null;

  return (
    <section className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-5" aria-labelledby="wishes-title">
      <h2 id="wishes-title" className="flex items-center gap-2 text-base font-semibold">
        <BellRing className="h-4 w-4" aria-hidden="true" />
        {matches.length === 1 ? "1 cliente espera" : `${matches.length} clientes esperan`} un reloj como este
      </h2>
      {!product.is_published && (
        <p className="text-sm text-muted-foreground">Publicalo para mandarles el link de la ficha.</p>
      )}
      <ul className="space-y-3">
        {matches.map(({ wish, overBudget }) => {
          const customer = Array.isArray(wish.customers) ? wish.customers[0] : wish.customers;
          if (!customer) return null;
          const message = renderTemplate(ARRIVAL.text, {
            nombre: firstName(customer.full_name),
            producto: product.name,
            precio: product.is_published && product.listing_price_usd ? formatUsd(product.listing_price_usd) : null,
            link: product.is_published ? productUrl : null,
          });
          const wa = whatsappUrl(customer.phone, message);
          return (
            <li key={wish.id} className="space-y-2 rounded-lg border bg-background p-3 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Link href={`/admin/clientes/${customer.id}`} className="font-medium hover:underline">
                    {customer.full_name}
                  </Link>
                  <p className="text-muted-foreground">
                    Pidió {[wish.brand, wish.model].filter(Boolean).join(" ")}
                    {wish.max_price_usd ? ` hasta ${formatUsd(wish.max_price_usd)}` : ""}
                    {overBudget ? " (este está algo por encima)" : ""}
                    {wish.notes ? ` · ${wish.notes}` : ""}
                  </p>
                </div>
                <WishStatusButtons wishId={wish.id} status="activo" productId={product.id} />
              </div>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={message} label="Copiar mensaje" />
                {wa && (
                  <a
                    href={wa}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
                  </a>
                )}
                {customer.instagram_username && (
                  <a
                    href={instagramDmUrl(customer.instagram_username)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-2 rounded-md border px-3 text-sm hover:bg-muted"
                  >
                    <Instagram className="h-4 w-4" aria-hidden="true" /> @{customer.instagram_username}
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
