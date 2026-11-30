import Link from "next/link";
import { BellRing, CalendarClock, Instagram, MessageCircle, Search } from "lucide-react";
import { requireStaffPage } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { CRM_STAGES, followUpState, stageInfo, whatsappUrl } from "@/lib/crm";
import { formatDate, todayMontevideo } from "@/lib/formatting/date";
import { formatUsd } from "@/lib/formatting/currency";
import { instagramDmUrl } from "@/lib/inquiry";
import {
  CrmNotSetUpError,
  dueFollowUps,
  listCustomers,
  stageCounts,
  wishMatchesInCatalogue,
  type CustomerListRow,
} from "@/services/crm";
import type { CrmStage } from "@/types/supabase";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CrmCustomerDialog } from "@/components/admin/crm/crm-controls";
import { CrmSetupNotice } from "@/components/admin/crm/crm-setup-notice";

export const metadata = { title: "Clientes (CRM)" };
export const dynamic = "force-dynamic";

function StageBadge({ stage }: { stage: CrmStage }) {
  const info = stageInfo(stage);
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${info.tone}`}>{info.label}</span>;
}

function ContactLinks({ customer }: { customer: Pick<CustomerListRow, "phone" | "instagram_username"> }) {
  const wa = whatsappUrl(customer.phone);
  return (
    <span className="flex items-center gap-1">
      {wa && (
        <a href={wa} target="_blank" rel="noreferrer" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Abrir WhatsApp">
          <MessageCircle className="h-4 w-4" />
        </a>
      )}
      {customer.instagram_username && (
        <a
          href={instagramDmUrl(customer.instagram_username)}
          target="_blank"
          rel="noreferrer"
          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label="Abrir Instagram"
        >
          <Instagram className="h-4 w-4" />
        </a>
      )}
    </span>
  );
}

export default async function CrmPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; etapa?: string }>;
}) {
  const ctx = await requireStaffPage();
  const isAdmin = ctx.profile.role === "admin";
  const { q = "", etapa } = await searchParams;
  const stage = CRM_STAGES.some((s) => s.value === etapa) ? (etapa as CrmStage) : null;
  const supabase = await createClient();
  const today = todayMontevideo();

  let data;
  try {
    const [customers, followUps, counts, matches] = await Promise.all([
      listCustomers(supabase, { q, stage }),
      dueFollowUps(supabase),
      stageCounts(supabase),
      wishMatchesInCatalogue(supabase),
    ]);
    data = { customers, followUps, counts, matches };
  } catch (error) {
    if (error instanceof CrmNotSetUpError) {
      return (
        <div className="space-y-6">
          <h1 className="font-serif text-2xl">Clientes</h1>
          <CrmSetupNotice />
        </div>
      );
    }
    throw error;
  }

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);
  const stageHref = (value: CrmStage | null) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value) params.set("etapa", value);
    const query = params.toString();
    return `/admin/clientes${query ? `?${query}` : ""}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl">Clientes</h1>
          <p className="text-sm text-muted-foreground">
            Historial, seguimientos y avisos de llegada. Los pedidos del sitio y los avisos entran solos.
          </p>
        </div>
        {isAdmin && <CrmCustomerDialog />}
      </div>

      {/* Para hoy */}
      {(data.followUps.length > 0 || data.matches.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.followUps.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <CalendarClock className="h-4 w-4" aria-hidden="true" />
                  Para escribir hoy ({data.followUps.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {data.followUps.map((c) => {
                    const state = followUpState(c.next_follow_up_on, today);
                    return (
                      <li key={c.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <div className="min-w-0">
                          <Link href={`/admin/clientes/${c.id}`} className="font-medium hover:underline">
                            {c.full_name}
                          </Link>
                          <p className="truncate text-muted-foreground">
                            {state === "vencido" ? `Atrasado desde el ${formatDate(c.next_follow_up_on)}` : "Hoy"}
                            {c.follow_up_note ? ` · ${c.follow_up_note}` : ""}
                          </p>
                        </div>
                        <ContactLinks customer={c} />
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
          {data.matches.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-sm font-medium">
                  <BellRing className="h-4 w-4" aria-hidden="true" />
                  Llegó lo que esperaban ({data.matches.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {data.matches.map(({ wish, products }) => {
                    const customer = Array.isArray(wish.customers) ? wish.customers[0] : wish.customers;
                    return (
                      <li key={wish.id} className="py-2 text-sm">
                        <Link href={`/admin/clientes/${wish.customer_id}`} className="font-medium hover:underline">
                          {customer?.full_name ?? "Cliente"}
                        </Link>{" "}
                        <span className="text-muted-foreground">
                          esperaba {[wish.brand, wish.model].filter(Boolean).join(" ")}
                          {wish.max_price_usd ? ` (hasta ${formatUsd(wish.max_price_usd)})` : ""}:
                        </span>
                        <ul className="mt-1 space-y-0.5">
                          {products.slice(0, 3).map(({ product, overBudget }) => (
                            <li key={product.id}>
                              <Link href={`/admin/productos/${product.id}`} className="text-primary hover:underline">
                                {product.name}
                              </Link>
                              {product.listing_price_usd ? ` · ${formatUsd(product.listing_price_usd)}` : ""}
                              {overBudget && <span className="text-amber-700"> · algo por encima de su presupuesto</span>}
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-1.5" aria-label="Filtrar por etapa">
          <Link
            href={stageHref(null)}
            className={`rounded-full border px-3 py-1 text-sm ${stage === null ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}
          >
            Todos ({total})
          </Link>
          {CRM_STAGES.map((s) => (
            <Link
              key={s.value}
              href={stageHref(s.value)}
              className={`rounded-full border px-3 py-1 text-sm ${stage === s.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"}`}
            >
              {s.label} ({data.counts[s.value] ?? 0})
            </Link>
          ))}
        </nav>
        <form className="flex gap-2" role="search">
          {stage && <input type="hidden" name="etapa" value={stage} />}
          <Input name="q" defaultValue={q} placeholder="Nombre, teléfono, @instagram, interés…" className="w-64" aria-label="Buscar cliente" />
          <Button type="submit" variant="outline" size="icon" aria-label="Buscar">
            <Search className="h-4 w-4" />
          </Button>
        </form>
      </div>

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead className="hidden md:table-cell">Intereses</TableHead>
                <TableHead className="hidden sm:table-cell">Último contacto</TableHead>
                <TableHead>Seguimiento</TableHead>
                <TableHead className="w-20"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.customers.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                    {q || stage ? "Ningún cliente coincide con la búsqueda." : "Todavía no hay clientes. Los pedidos y avisos del sitio aparecen acá solos."}
                  </TableCell>
                </TableRow>
              )}
              {data.customers.map((c) => {
                const state = followUpState(c.next_follow_up_on, today);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Link href={`/admin/clientes/${c.id}`} className="font-medium hover:underline">
                        {c.full_name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {[c.phone, c.instagram_username ? `@${c.instagram_username}` : null].filter(Boolean).join(" · ") || "Sin contacto"}
                      </p>
                    </TableCell>
                    <TableCell>
                      <StageBadge stage={c.stage} />
                    </TableCell>
                    <TableCell className="hidden max-w-xs truncate text-sm text-muted-foreground md:table-cell">
                      {c.interests ?? "—"}
                    </TableCell>
                    <TableCell className="hidden text-sm sm:table-cell">{c.last_contact_at ? formatDate(c.last_contact_at) : "—"}</TableCell>
                    <TableCell className="text-sm">
                      {c.next_follow_up_on ? (
                        <span className={state === "vencido" ? "font-medium text-destructive" : state === "hoy" ? "font-medium text-amber-700" : ""}>
                          {state === "hoy" ? "Hoy" : formatDate(c.next_follow_up_on)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <ContactLinks customer={c} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
