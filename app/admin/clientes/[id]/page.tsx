import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BellRing, Instagram, Mail, MessageCircle, Phone } from "lucide-react";
import { requireStaffPage } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CUSTOMER_SOURCES, followUpState, interactionLabel, matchWish, stageInfo, whatsappUrl } from "@/lib/crm";
import { formatDate, formatDateTime, todayMontevideo } from "@/lib/formatting/date";
import { formatUsd } from "@/lib/formatting/currency";
import { instagramDmUrl } from "@/lib/inquiry";
import { siteUrl } from "@/lib/site";
import { uuidSchema } from "@/lib/validation/money";
import { CrmNotSetUpError, getCustomerDetail } from "@/services/crm";
import { isAiConnected } from "@/services/ai/client";
import type { CrmInteractionKind } from "@/types/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  CrmCustomerDialog,
  DeleteInteractionButton,
  FollowUpEditor,
  InteractionForm,
  StageSelect,
  WishDialog,
  WishStatusButtons,
} from "@/components/admin/crm/crm-controls";
import { MessageComposer } from "@/components/admin/crm/message-composer";
import { CrmSetupNotice } from "@/components/admin/crm/crm-setup-notice";

export const metadata = { title: "Cliente" };
export const dynamic = "force-dynamic";

type TimelineItem = {
  key: string;
  date: string;
  title: string;
  body: string;
  href?: string;
  interactionId?: string;
};

const one = <T,>(value: T | T[] | null | undefined): T | null => (Array.isArray(value) ? (value[0] ?? null) : (value ?? null));

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireStaffPage();
  const isAdmin = ctx.profile.role === "admin";
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  const supabase = await createClient();
  let detail;
  try {
    detail = await getCustomerDetail(supabase, id);
  } catch (error) {
    if (error instanceof CrmNotSetUpError) return <CrmSetupNotice />;
    throw error;
  }
  if (!detail) notFound();
  const { customer, interactions, wishes, sales, orders } = detail;

  const [{ data: products }, { data: siteSetting }, aiEnabled] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, slug, brand, model, reference_number, listing_price_usd, is_published, status")
      .is("deleted_at", null)
      .in("status", ["disponible", "reservado"])
      .order("updated_at", { ascending: false })
      .limit(300),
    supabase.from("application_settings").select("value").eq("key", "site_url").maybeSingle(),
    isAdmin ? isAiConnected() : Promise.resolve(false),
  ]);
  const settingsUrl = (siteSetting?.value as { value?: string } | null)?.value ?? null;
  const baseUrl = siteUrl(settingsUrl);
  const today = todayMontevideo();
  const stage = stageInfo(customer.stage);
  const followState = followUpState(customer.next_follow_up_on, today);
  const wa = whatsappUrl(customer.phone);
  const source = CUSTOMER_SOURCES.find((s) => s.value === customer.source)?.label;

  // Historial unificado: interacciones + ventas + pedidos (los pedidos ya dejan
  // una interacción, así que solo se agregan las ventas).
  const timeline: TimelineItem[] = [
    ...interactions.map((item) => {
      const product = one(item.products);
      return {
        key: `i-${item.id}`,
        date: item.occurred_at,
        title: interactionLabel(item.kind as CrmInteractionKind),
        body: item.body,
        href: item.product_id ? `/admin/productos/${item.product_id}` : undefined,
        interactionId: item.id,
        ...(product && !item.body.includes(product.name) ? { body: `${item.body} — ${product.name}` } : {}),
      };
    }),
    ...sales.map((sale) => ({
      key: `s-${sale.id}`,
      date: `${sale.sale_date}T12:00:00-03:00`,
      title: sale.is_cancelled ? "Venta (cancelada)" : "Venta",
      body: `${one(sale.products)?.name ?? "Producto"} · ${formatUsd(sale.amount_usd)}`,
      href: `/admin/productos/${sale.product_id}`,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  // Avisos activos que ya tienen algo en el catálogo.
  const wishMatches = new Map(
    wishes
      .filter((w) => w.status === "activo")
      .map((w) => [
        w.id,
        (products ?? []).filter((p) => p.is_published && p.status === "disponible" && matchWish(w, p).match),
      ])
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button asChild variant="ghost" size="icon" aria-label="Volver a clientes">
            <Link href="/admin/clientes">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="font-serif text-2xl">{customer.full_name}</h1>
            <p className="text-sm text-muted-foreground">
              {stage.hint}
              {source ? ` · llegó por ${source}` : ""} · cliente desde el {formatDate(customer.created_at)}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isAdmin ? (
            <StageSelect customerId={customer.id} stage={customer.stage} />
          ) : (
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${stage.tone}`}>{stage.label}</span>
          )}
          {isAdmin && (
            <CrmCustomerDialog
              customer={{
                id: customer.id,
                full_name: customer.full_name,
                phone: customer.phone,
                email: customer.email,
                instagram_username: customer.instagram_username,
                stage: customer.stage,
                source: customer.source,
                interests: customer.interests,
                notes: customer.notes,
              }}
            />
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {isAdmin && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Escribirle</CardTitle>
              </CardHeader>
              <CardContent>
                <MessageComposer
                  customer={{
                    id: customer.id,
                    full_name: customer.full_name,
                    phone: customer.phone,
                    instagram_username: customer.instagram_username,
                  }}
                  products={(products ?? []).map((p) => ({
                    id: p.id,
                    name: p.name,
                    slug: p.slug,
                    listing_price_usd: p.listing_price_usd,
                    is_published: p.is_published,
                  }))}
                  siteUrl={baseUrl}
                  aiEnabled={aiEnabled}
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Historial</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {isAdmin && (
                <InteractionForm customerId={customer.id} products={(products ?? []).map((p) => ({ id: p.id, name: p.name }))} />
              )}
              {timeline.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">Todavía no hay nada registrado.</p>
              ) : (
                <ol className="relative space-y-4 border-l pl-5">
                  {timeline.map((item) => (
                    <li key={item.key} className="relative">
                      <span className="absolute -left-[1.6rem] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-primary" aria-hidden="true" />
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 text-sm">
                          <p className="font-medium">
                            {item.title}{" "}
                            <span className="font-normal text-muted-foreground">· {formatDateTime(item.date)}</span>
                          </p>
                          <p className="whitespace-pre-line text-muted-foreground">
                            {item.href ? (
                              <Link href={item.href} className="hover:underline">
                                {item.body}
                              </Link>
                            ) : (
                              item.body
                            )}
                          </p>
                        </div>
                        {isAdmin && item.interactionId && <DeleteInteractionButton id={item.interactionId} customerId={customer.id} />}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Contacto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {customer.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="hover:underline">
                    {customer.phone}
                  </a>
                </p>
              )}
              {wa && (
                <p className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <a href={wa} target="_blank" rel="noreferrer" className="hover:underline">
                    WhatsApp
                  </a>
                </p>
              )}
              {customer.instagram_username && (
                <p className="flex items-center gap-2">
                  <Instagram className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <a href={instagramDmUrl(customer.instagram_username)} target="_blank" rel="noreferrer" className="hover:underline">
                    @{customer.instagram_username}
                  </a>
                </p>
              )}
              {customer.email && (
                <p className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                  <a href={`mailto:${customer.email}`} className="hover:underline">
                    {customer.email}
                  </a>
                </p>
              )}
              {!customer.phone && !customer.instagram_username && !customer.email && (
                <p className="text-muted-foreground">Sin datos de contacto.</p>
              )}
              {customer.interests && (
                <p className="pt-2">
                  <span className="font-medium">Intereses:</span> {customer.interests}
                </p>
              )}
              {customer.notes && <p className="whitespace-pre-line text-muted-foreground">{customer.notes}</p>}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Próximo seguimiento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {customer.next_follow_up_on ? (
                <p className={followState === "vencido" ? "font-medium text-destructive" : followState === "hoy" ? "font-medium text-amber-700" : ""}>
                  {followState === "hoy" ? "Hoy" : formatDate(customer.next_follow_up_on)}
                  {followState === "vencido" ? " (atrasado)" : ""}
                  {customer.follow_up_note ? ` · ${customer.follow_up_note}` : ""}
                </p>
              ) : (
                <p className="text-muted-foreground">Sin seguimiento agendado.</p>
              )}
              {isAdmin && (
                <FollowUpEditor customerId={customer.id} date={customer.next_follow_up_on} note={customer.follow_up_note} />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <BellRing className="h-4 w-4" aria-hidden="true" /> Avisame cuando llegue
              </CardTitle>
              {isAdmin && <WishDialog customerId={customer.id} />}
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {wishes.length === 0 && <p className="text-muted-foreground">No pidió avisos.</p>}
              {wishes.map((wish) => {
                const matches = wishMatches.get(wish.id) ?? [];
                return (
                  <div key={wish.id} className={`space-y-2 rounded-lg border p-3 ${wish.status !== "activo" ? "opacity-60" : ""}`}>
                    <div>
                      <p className="font-medium">
                        {[wish.brand, wish.model].filter(Boolean).join(" ")}
                        {wish.max_price_usd ? ` · hasta ${formatUsd(wish.max_price_usd)}` : ""}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {wish.status === "activo"
                          ? `Activo desde el ${formatDate(wish.created_at)}${wish.source === "web" ? " · pedido desde el sitio" : ""}`
                          : wish.status === "avisado"
                            ? `Avisado el ${formatDate(wish.notified_at)}`
                            : "Cerrado"}
                      </p>
                      {wish.notes && <p className="text-muted-foreground">{wish.notes}</p>}
                    </div>
                    {matches.length > 0 && (
                      <ul className="space-y-0.5 rounded-md bg-emerald-50 p-2 text-emerald-900">
                        {matches.slice(0, 3).map((p) => (
                          <li key={p.id}>
                            Coincide:{" "}
                            <Link href={`/admin/productos/${p.id}`} className="font-medium hover:underline">
                              {p.name}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                    {isAdmin && (
                      <WishStatusButtons wishId={wish.id} status={wish.status} productId={matches[0]?.id} />
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {orders.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Pedidos del sitio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1 text-sm">
                {orders.map((order) => (
                  <p key={order.id}>
                    <Link href="/admin/pedidos" className="hover:underline">
                      {one(order.products)?.name ?? "Producto"}
                    </Link>{" "}
                    <span className="text-muted-foreground">
                      · {formatDate(order.created_at)} · {order.status}
                    </span>
                  </p>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
