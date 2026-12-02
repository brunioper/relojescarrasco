import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminAction } from "@/lib/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { describeAiError } from "@/lib/ai/connection";
import { firstName, interactionLabel } from "@/lib/crm";
import { siteUrl } from "@/lib/site";
import { readAiBudget, recordAiUsage } from "@/services/ai/budget";
import { AiNotConfiguredError, Anthropic, isAiConnected } from "@/services/ai/client";
import { suggestCrmReply, type ReplyContext } from "@/services/ai/crm-reply";
import type { CrmInteractionKind } from "@/types/supabase";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Respuesta sugerida para un cliente. Solo administradores; no guarda ni
 * envía nada: devuelve borradores para copiar.
 */

const bodySchema = z.object({
  customerId: z.string().uuid(),
  incoming: z.string().trim().min(2, "Pegá el mensaje del cliente.").max(2000),
  productId: z.string().uuid().nullable().optional(),
});

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  const ctx = await requireAdminAction();
  if (!ctx) return fail(401, "No tiene permisos.");

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Datos inválidos.");

  const admin = createAdminClient();
  if (!(await isAiConnected(admin))) {
    return fail(503, "La IA no está conectada (Configuración → Inteligencia artificial). Podés usar las plantillas.");
  }

  const supabase = await createClient();
  const [{ data: customer }, { data: history }, productResult, { data: settings }] = await Promise.all([
    supabase
      .from("customers")
      .select("full_name, stage, interests, notes")
      .eq("id", parsed.data.customerId)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("customer_interactions")
      .select("kind, body, occurred_at")
      .eq("customer_id", parsed.data.customerId)
      .order("occurred_at", { ascending: false })
      .limit(8),
    parsed.data.productId
      ? supabase
          .from("products")
          .select("name, brand, status, is_published, listing_price_usd, condition, includes_box, includes_documentation, slug")
          .eq("id", parsed.data.productId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from("application_settings").select("key, value").in("key", ["address", "site_url"]),
  ]);
  if (!customer) return fail(404, "No se encontró el cliente.");

  const setting = (key: string) => {
    const raw = settings?.find((row) => row.key === key)?.value as { value?: unknown } | undefined;
    return typeof raw?.value === "string" && raw.value.trim() ? raw.value.trim() : null;
  };
  const product = productResult.data;

  const context: ReplyContext = {
    customer: {
      firstName: firstName(customer.full_name),
      stage: customer.stage,
      interests: customer.interests,
      notes: customer.notes,
    },
    history: (history ?? []).map((item) => ({
      kind: interactionLabel(item.kind as CrmInteractionKind),
      body: item.body,
      date: item.occurred_at.slice(0, 10),
    })),
    product: product
      ? {
          name: product.name,
          brand: product.brand,
          status: product.status,
          published: product.is_published,
          priceUsd: product.listing_price_usd,
          condition: product.condition || null,
          includesBox: product.includes_box,
          includesPapers: product.includes_documentation,
          url: product.is_published ? `${siteUrl(setting("site_url"))}/catalogo/${product.slug}` : null,
        }
      : null,
    business: { address: setting("address") },
  };

  const { usage, budget, exceeded } = await readAiBudget(admin);
  if (exceeded) {
    return fail(429, `Se alcanzó el tope de IA de este mes (US$ ${budget}). Podés subirlo en Configuración o usar las plantillas.`);
  }

  try {
    const result = await suggestCrmReply({ incoming: parsed.data.incoming, context });
    const next = await recordAiUsage(admin, usage, result.costUsd, ctx.userId);
    return NextResponse.json({ ok: true, ...result.reply, costUsd: result.costUsd, monthUsd: next.usd });
  } catch (error) {
    if (error instanceof AiNotConfiguredError) return fail(503, "La IA no está conectada (Configuración → Inteligencia artificial).");
    if (error instanceof Anthropic.APIError) {
      return fail(502, describeAiError({ status: error.status, message: error.message }));
    }
    console.error("[crm] no se pudo sugerir la respuesta");
    return fail(500, "No se pudo sugerir una respuesta. Probá de nuevo o usá una plantilla.");
  }
}
