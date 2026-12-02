import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/types/supabase";
import { matchWish, normalizeText } from "@/lib/crm";
import { todayMontevideo } from "@/lib/formatting/date";

/**
 * Lecturas del CRM. Usan el cliente con la sesión de la persona (RLS:
 * el personal lee, solo un administrador escribe).
 *
 * Si todavía no se aplicó la actualización de la base (Etapa 4), las
 * funciones lanzan CrmNotSetUpError y las páginas muestran cómo hacerlo.
 */

type Db = SupabaseClient<Database>;

export class CrmNotSetUpError extends Error {
  constructor() {
    super("Falta aplicar la actualización de la base de datos del CRM (ver BLOQUEOS.md, punto 7.1).");
    this.name = "CrmNotSetUpError";
  }
}

/** Tabla o columna inexistente: la migración de la Etapa 4 no está aplicada. */
export function isCrmMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return ["42P01", "PGRST205", "42703", "PGRST204"].includes(error.code ?? "") || /crm_|customer_wishes|customer_interactions/.test(error.message ?? "");
}

type DbResult = { data: unknown; error: { code?: string; message?: string } | null };

/** Lanza si hubo error; si no, devuelve las filas (nunca null). */
function check<R extends DbResult>(result: R): NonNullable<R["data"]> {
  if (isCrmMissing(result.error)) throw new CrmNotSetUpError();
  if (result.error) throw new Error("No se pudieron leer los datos del CRM.");
  return (result.data ?? []) as NonNullable<R["data"]>;
}

export const CUSTOMER_LIST_COLUMNS =
  "id, full_name, phone, email, instagram_username, stage, interests, source, next_follow_up_on, follow_up_note, last_contact_at, created_at";

export type CustomerListRow = Pick<
  Tables<"customers">,
  | "id"
  | "full_name"
  | "phone"
  | "email"
  | "instagram_username"
  | "stage"
  | "interests"
  | "source"
  | "next_follow_up_on"
  | "follow_up_note"
  | "last_contact_at"
  | "created_at"
>;

export async function listCustomers(
  db: Db,
  filters: { q?: string; stage?: Tables<"customers">["stage"] | null }
): Promise<CustomerListRow[]> {
  let query = db.from("customers").select(CUSTOMER_LIST_COLUMNS).is("deleted_at", null);
  if (filters.stage) query = query.eq("stage", filters.stage);
  const q = filters.q?.trim().replace(/[%,()]/g, " ").slice(0, 80);
  if (q) {
    const digits = q.replace(/\D/g, "");
    const parts = [`full_name.ilike.%${q}%`, `instagram_username.ilike.%${q.replace(/^@/, "")}%`, `email.ilike.%${q}%`, `interests.ilike.%${q}%`];
    if (digits.length >= 4) parts.push(`phone_key.ilike.%${digits.replace(/^598/, "").replace(/^0+/, "")}%`);
    query = query.or(parts.join(","));
  }
  const rows = check(await query.order("last_contact_at", { ascending: false, nullsFirst: false }).limit(300));
  return rows as CustomerListRow[];
}

/** Seguimientos para hoy o atrasados. */
export async function dueFollowUps(db: Db): Promise<CustomerListRow[]> {
  const rows = check(
    await db
      .from("customers")
      .select(CUSTOMER_LIST_COLUMNS)
      .is("deleted_at", null)
      .lte("next_follow_up_on", todayMontevideo())
      .order("next_follow_up_on")
      .limit(50)
  );
  return rows as CustomerListRow[];
}

/** Cantidad para el menú del panel (0 si el CRM todavía no está aplicado). */
export async function dueFollowUpsCount(db: Db): Promise<number> {
  const { count, error } = await db
    .from("customers")
    .select("id", { count: "exact", head: true })
    .is("deleted_at", null)
    .lte("next_follow_up_on", todayMontevideo());
  return error ? 0 : (count ?? 0);
}

export async function stageCounts(db: Db): Promise<Record<string, number>> {
  const rows = check(await db.from("customers").select("stage").is("deleted_at", null).limit(5000));
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.stage] = (counts[row.stage] ?? 0) + 1;
  return counts;
}

export async function getCustomerDetail(db: Db, id: string) {
  const customerResult = await db.from("customers").select("*").eq("id", id).is("deleted_at", null).maybeSingle();
  if (isCrmMissing(customerResult.error)) throw new CrmNotSetUpError();
  const customer = customerResult.data;
  if (!customer) return null;
  // La columna "stage" solo existe con la Etapa 4 aplicada.
  if (!("stage" in customer)) throw new CrmNotSetUpError();

  const [interactions, wishes, sales, orders] = await Promise.all([
    db
      .from("customer_interactions")
      .select("id, kind, body, occurred_at, product_id, created_by, products(name, slug)")
      .eq("customer_id", id)
      .order("occurred_at", { ascending: false })
      .limit(200),
    db
      .from("customer_wishes")
      .select("id, brand, model, max_price_usd, notes, status, source, notified_at, notified_product_id, created_at")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
    db
      .from("sales")
      .select("id, sale_date, amount_usd, is_cancelled, product_id, products(name)")
      .eq("customer_id", id)
      .order("sale_date", { ascending: false }),
    db
      .from("order_requests")
      .select("id, status, created_at, delivery_method, products(name)")
      .eq("customer_id", id)
      .order("created_at", { ascending: false }),
  ]);

  return {
    customer,
    interactions: check(interactions),
    wishes: check(wishes),
    sales: sales.data ?? [],
    orders: check(orders),
  };
}

export type PublishedProductForMatch = {
  id: string;
  name: string;
  brand: string;
  model: string | null;
  reference_number: string | null;
  listing_price_usd: number | null;
  slug: string;
};

/** Avisos activos que coinciden con algo publicado hoy en el catálogo. */
export async function wishMatchesInCatalogue(db: Db) {
  const [wishesResult, productsResult] = await Promise.all([
    db
      .from("customer_wishes")
      .select("id, brand, model, max_price_usd, created_at, customer_id, customers(id, full_name)")
      .eq("status", "activo")
      .order("created_at")
      .limit(500),
    db
      .from("products")
      .select("id, name, brand, model, reference_number, listing_price_usd, slug")
      .eq("is_published", true)
      .is("deleted_at", null)
      .eq("status", "disponible")
      .limit(1000),
  ]);
  const wishes = check(wishesResult);
  const products = (productsResult.data ?? []) as PublishedProductForMatch[];

  return wishes
    .map((wish) => ({
      wish,
      products: products
        .map((product) => ({ product, ...matchWish(wish, product) }))
        .filter((m) => m.match),
    }))
    .filter((entry) => entry.products.length > 0);
}

/** Clientes que esperan un producto como este (para la ficha del producto en el panel). */
export async function wishesForProduct(db: Db, product: Omit<PublishedProductForMatch, "id" | "slug">) {
  const brand = normalizeText(product.brand).split(" ")[0];
  if (!brand) return [];
  const { data, error } = await db
    .from("customer_wishes")
    .select("id, brand, model, max_price_usd, notes, created_at, customer_id, customers(id, full_name, phone, instagram_username)")
    .eq("status", "activo")
    .ilike("brand", `%${brand}%`)
    .limit(200);
  if (error) return []; // CRM sin aplicar: la ficha del producto sigue funcionando.
  return (data ?? [])
    .map((wish) => ({ wish, ...matchWish(wish, product) }))
    .filter((m) => m.match);
}
