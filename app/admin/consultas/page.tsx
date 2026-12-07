import Link from "next/link";
import { requireStaffPage } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { InquiryStatusSelect, WhatsAppReplyButton } from "@/components/admin/inquiry-actions";
import { formatDateTime } from "@/lib/formatting/date";
import { formatUsd } from "@/lib/formatting/currency";
import type { InquiryKind, InquiryStatus } from "@/types/supabase";

export const metadata = { title: "Consultas" };
export const dynamic = "force-dynamic";

const KIND_LABEL: Record<InquiryKind, string> = {
  reloj: "Quiere un reloj",
  contacto: "Contacto",
  vender: "Quiere vender",
};

const STATUS_LABEL: Record<InquiryStatus, string> = {
  nueva: "Nueva",
  contactada: "Contactada",
  cerrada: "Cerrada",
};

function greeting(kind: InquiryKind, name: string, product: string | null): string {
  const first = name.trim().split(/\s+/)[0];
  const hola = `Hola ${first}, te escribo de Relojes Carrasco`;
  if (kind === "reloj" && product) return `${hola} por tu consulta sobre el ${product}.`;
  if (kind === "vender") return `${hola} por el reloj que querés vender. ¿Nos mandás unas fotos?`;
  return `${hola} por tu consulta en la web.`;
}

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string }>;
}) {
  const ctx = await requireStaffPage();
  const params = await searchParams;
  const supabase = await createClient();
  const isAdmin = ctx.profile.role === "admin";
  const estado = (["nueva", "contactada", "cerrada"] as const).find((s) => s === params.estado);

  let query = supabase
    .from("inquiries")
    .select("id, kind, product_label, name, phone, message, status, created_at, quoted_price_usd, promotion_name, products(slug)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (estado) query = query.eq("status", estado);

  const { data: inquiries, error } = await query;

  const filters = [
    ["", "Todas"],
    ["nueva", "Nuevas"],
    ["contactada", "Contactadas"],
    ["cerrada", "Cerradas"],
  ] as const;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-2xl">Consultas</h1>
        <p className="text-sm text-muted-foreground">
          Lo que la gente deja en el sitio (“Quiero este reloj”, Contacto y “Vendé tu reloj”), con su
          WhatsApp. Al tocar “Escribir por WhatsApp” se abre el chat con un saludo listo y la consulta
          pasa a “Contactada”.
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-5 text-sm">
          <p className="font-medium">Falta activar las consultas.</p>
          <p className="mt-1 text-muted-foreground">
            Pegá el archivo <code>supabase/produccion/consultas.sql</code> en Supabase → SQL Editor →
            Run (ver BLOQUEOS.md). Mientras tanto, el sitio ofrece Instagram y WhatsApp.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-1">
            {filters.map(([value, label]) => (
              <Button key={value} asChild variant={(estado ?? "") === value ? "default" : "outline"} size="sm">
                <Link href={value ? `/admin/consultas?estado=${value}` : "/admin/consultas"}>{label}</Link>
              </Button>
            ))}
          </div>

          {(inquiries ?? []).length === 0 && (
            <div className="rounded-xl border bg-card py-12 text-center text-sm text-muted-foreground">
              No hay consultas para mostrar.
            </div>
          )}

          <ul className="space-y-3">
            {(inquiries ?? []).map((inquiry) => (
              <li
                key={inquiry.id}
                className={`rounded-xl border bg-card p-4 sm:p-5 ${inquiry.status === "nueva" ? "border-gold/60" : ""}`}
              >
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {inquiry.status === "nueva" && <Badge className="bg-gold text-sidebar hover:bg-gold">Nueva</Badge>}
                  <Badge variant="outline">{KIND_LABEL[inquiry.kind]}</Badge>
                  <span>{formatDateTime(inquiry.created_at)}</span>
                </div>

                <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-1">
                    <p className="text-base font-medium">{inquiry.name}</p>
                    <p className="text-sm tabular">{inquiry.phone}</p>
                    {inquiry.product_label && (
                      <p className="text-sm">
                        {inquiry.products?.slug ? (
                          <Link
                            href={`/catalogo/${inquiry.products.slug}`}
                            target="_blank"
                            className="underline underline-offset-4"
                          >
                            {inquiry.product_label}
                          </Link>
                        ) : (
                          inquiry.product_label
                        )}
                      </p>
                    )}
                    {inquiry.promotion_name && inquiry.quoted_price_usd !== null && (
                      <p className="text-sm">
                        <span className="rounded bg-foreground px-1.5 py-0.5 font-mono text-xs text-gold">{inquiry.promotion_name}</span>{" "}
                        Vio el precio <strong className="tabular">{formatUsd(Number(inquiry.quoted_price_usd))}</strong>
                      </p>
                    )}
                    {inquiry.message && (
                      <p className="whitespace-pre-line pt-1 text-sm text-muted-foreground">{inquiry.message}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <WhatsAppReplyButton
                      inquiryId={inquiry.id}
                      phone={inquiry.phone}
                      greeting={greeting(inquiry.kind, inquiry.name, inquiry.product_label)}
                      markContacted={isAdmin && inquiry.status === "nueva"}
                    />
                    {isAdmin ? (
                      <InquiryStatusSelect inquiryId={inquiry.id} status={inquiry.status} />
                    ) : (
                      <Badge variant="secondary">{STATUS_LABEL[inquiry.status]}</Badge>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
