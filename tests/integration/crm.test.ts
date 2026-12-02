import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/supabase";
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  ANON_KEY,
  SERVICE_ROLE_KEY,
  SUPABASE_URL,
  VIEWER_EMAIL,
  VIEWER_PASSWORD,
  supabaseAvailable,
} from "./setup";

/**
 * Etapa 4 (CRM) contra la base real: los pedidos y avisos del sitio crean o
 * enlazan al cliente, el personal lee, solo un administrador escribe y el
 * público no ve nada.
 */

let available = false;
let service: SupabaseClient<Database>;
let admin: SupabaseClient<Database>;
let viewer: SupabaseClient<Database>;
let anon: SupabaseClient<Database>;
let adminId = "";
const stamp = Date.now().toString().slice(-6);

const client = (key: string) =>
  createClient<Database>(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });

beforeEach(() => {
  if (!available) throw new Error("Supabase local no disponible o sin datos de prueba. Ejecutar: supabase start");
});

beforeAll(async () => {
  available = await supabaseAvailable();
  if (!available) return;
  service = client(SERVICE_ROLE_KEY);
  admin = client(ANON_KEY);
  viewer = client(ANON_KEY);
  anon = client(ANON_KEY);
  const { data } = await admin.auth.signInWithPassword({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  const { data: viewerData } = await viewer.auth.signInWithPassword({ email: VIEWER_EMAIL, password: VIEWER_PASSWORD });
  if (!data.user || !viewerData.user) available = false;
  adminId = data.user?.id ?? "";
});

describe("pedidos del sitio → CRM", () => {
  it("un pedido enlaza al cliente existente por teléfono (en cualquier formato) y queda en su historial", async () => {
    const phone = `099 ${stamp.slice(0, 3)} ${stamp.slice(3)}`;
    const { data: customer } = await service
      .from("customers")
      .insert({ full_name: `Cliente CRM ${stamp}`, phone })
      .select("id")
      .single();
    const { data: product } = await service
      .from("products")
      .insert({ name: `Reloj CRM ${stamp}`, brand: "Omega", slug: `reloj-crm-${stamp}`, is_published: true, status: "disponible" })
      .select("id")
      .single();

    const { data: orderId, error } = await anon.rpc("create_order_request", {
      p_product_id: product!.id,
      p_first_name: "Cliente",
      p_last_name: "CRM",
      p_phone: `+598 99${stamp}`,
      p_instagram_username: null,
      p_delivery_method: "retiro",
      p_shipping_address: null,
    });
    expect(error).toBeNull();

    const { data: order } = await service.from("order_requests").select("customer_id").eq("id", orderId as string).single();
    expect(order?.customer_id).toBe(customer!.id);

    const { data: history } = await service
      .from("customer_interactions")
      .select("kind, body")
      .eq("customer_id", customer!.id);
    expect(history?.some((h) => h.kind === "pedido" && h.body.includes(`Reloj CRM ${stamp}`))).toBe(true);
  });
});

describe("avisame cuando llegue", () => {
  it("el público deja un aviso; queda con su cliente y no lo puede leer", async () => {
    const { error } = await anon.rpc("create_wish_request", {
      p_full_name: `Aviso ${stamp}`,
      p_phone: null,
      p_instagram_username: `@aviso_${stamp}`,
      p_brand: "Rolex",
      p_model: "Submariner",
      p_max_price_usd: 9000,
      p_notes: null,
    });
    expect(error).toBeNull();

    const { data: wishes } = await service
      .from("customer_wishes")
      .select("brand, source, customers(instagram_username)")
      .eq("source", "web")
      .eq("brand", "Rolex");
    expect(wishes?.some((w) => (Array.isArray(w.customers) ? w.customers[0] : w.customers)?.instagram_username === `aviso_${stamp}`)).toBe(true);

    const { data: asAnon } = await anon.from("customer_wishes").select("id");
    expect(asAnon ?? []).toHaveLength(0);
  });

  it("sin forma de contacto o sin marca se rechaza", async () => {
    const { error: noContact } = await anon.rpc("create_wish_request", {
      p_full_name: "Sin contacto",
      p_phone: "",
      p_instagram_username: "",
      p_brand: "Rolex",
      p_model: null,
      p_max_price_usd: null,
      p_notes: null,
    });
    expect(noContact?.message).toMatch(/VALIDATION/);

    const { error: noBrand } = await anon.rpc("create_wish_request", {
      p_full_name: "Sin marca",
      p_phone: "099111222",
      p_instagram_username: null,
      p_brand: " ",
      p_model: null,
      p_max_price_usd: null,
      p_notes: null,
    });
    expect(noBrand?.message).toMatch(/VALIDATION/);
  });
});

describe("permisos del CRM", () => {
  it("el personal lee; solo un administrador escribe historial, avisos y etapa", async () => {
    const { data: customer } = await service
      .from("customers")
      .insert({ full_name: `Permisos ${stamp}` })
      .select("id")
      .single();

    const { error: viewerInsert } = await viewer
      .from("customer_interactions")
      .insert({ customer_id: customer!.id, body: "intruso" });
    expect(viewerInsert).not.toBeNull();

    const { error: adminInsert } = await admin
      .from("customer_interactions")
      .insert({ customer_id: customer!.id, kind: "llamada", body: "Llamó", created_by: adminId });
    expect(adminInsert).toBeNull();

    const { data: asViewer } = await viewer.from("customer_interactions").select("id").eq("customer_id", customer!.id);
    expect(asViewer).toHaveLength(1);

    const { data: touched } = await service.from("customers").select("last_contact_at").eq("id", customer!.id).single();
    expect(touched?.last_contact_at).not.toBeNull();

    const { error: adminWish } = await admin
      .from("customer_wishes")
      .insert({ customer_id: customer!.id, brand: "Tudor", created_by: adminId });
    expect(adminWish).toBeNull();

    const { data: viewerStage } = await viewer
      .from("customers")
      .update({ stage: "negociando" })
      .eq("id", customer!.id)
      .select("id");
    expect(viewerStage ?? []).toHaveLength(0);

    const { error: adminStage } = await admin.from("customers").update({ stage: "negociando" }).eq("id", customer!.id);
    expect(adminStage).toBeNull();
  });

  it("nadie ejecuta directo la función interna que crea clientes", async () => {
    const { error } = await admin.rpc("crm_find_or_create_customer" as never, {
      p_full_name: "x",
      p_phone: "1",
      p_instagram_username: null,
      p_source: "web",
    } as never);
    expect(error).not.toBeNull();
  });
});
