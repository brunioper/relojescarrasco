"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Instagram, Loader2, MessageCircle, Sparkles } from "lucide-react";
import { MESSAGE_TEMPLATES, firstName, renderTemplate, whatsappUrl } from "@/lib/crm";
import { instagramDmUrl } from "@/lib/inquiry";
import { formatUsd } from "@/lib/formatting/currency";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, selectClass } from "@/components/admin/crm/crm-controls";

export type ComposerProduct = {
  id: string;
  name: string;
  slug: string;
  listing_price_usd: number | null;
  is_published: boolean;
};

type AiResult = { replies: { label: string; text: string }[]; next_step: string | null };

/**
 * Armar un mensaje para el cliente: plantilla o respuesta sugerida por IA.
 * Nada se envía solo: se copia (Instagram no deja precargar texto) o se
 * abre WhatsApp con el texto listo.
 */
export function MessageComposer({
  customer,
  products,
  siteUrl,
  aiEnabled,
}: {
  customer: { id: string; full_name: string; phone: string | null; instagram_username: string | null };
  products: ComposerProduct[];
  siteUrl: string;
  aiEnabled: boolean;
}) {
  const [mode, setMode] = React.useState<"plantilla" | "ia">(aiEnabled ? "ia" : "plantilla");
  const [templateId, setTemplateId] = React.useState(MESSAGE_TEMPLATES[0]!.id);
  const [productId, setProductId] = React.useState("");
  const [text, setText] = React.useState("");
  const [incoming, setIncoming] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [ai, setAi] = React.useState<AiResult | null>(null);

  const product = products.find((p) => p.id === productId) ?? null;

  React.useEffect(() => {
    if (mode !== "plantilla") return;
    const template = MESSAGE_TEMPLATES.find((t) => t.id === templateId)!;
    setText(
      renderTemplate(template.text, {
        nombre: firstName(customer.full_name),
        producto: product?.name ?? null,
        precio: product?.is_published && product.listing_price_usd ? formatUsd(product.listing_price_usd) : null,
        link: product?.is_published ? `${siteUrl}/catalogo/${product.slug}` : null,
      })
    );
  }, [mode, templateId, product, customer.full_name, siteUrl]);

  const suggest = async () => {
    setLoading(true);
    setAi(null);
    try {
      const response = await fetch("/api/admin/crm/respuesta", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customerId: customer.id, incoming, productId: productId || null }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        toast.error(data?.error ?? "No se pudo sugerir una respuesta.");
        return;
      }
      setAi({ replies: data.replies, next_step: data.next_step });
      setText(data.replies[0]?.text ?? "");
    } finally {
      setLoading(false);
    }
  };

  const wa = whatsappUrl(customer.phone, text || undefined);
  const ig = customer.instagram_username ? instagramDmUrl(customer.instagram_username) : null;

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-md border p-0.5 text-sm" role="tablist" aria-label="Cómo armar el mensaje">
        {(
          [
            ["ia", "Respuesta sugerida"],
            ["plantilla", "Plantillas"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={mode === value}
            onClick={() => setMode(value)}
            className={`rounded px-3 py-1.5 ${mode === value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {mode === "plantilla" && (
          <div className="space-y-1.5">
            <Label htmlFor="composer-template">Plantilla</Label>
            <select id="composer-template" value={templateId} onChange={(e) => setTemplateId(e.target.value)} className={selectClass}>
              {MESSAGE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="composer-product">Producto (opcional)</Label>
          <select id="composer-product" value={productId} onChange={(e) => setProductId(e.target.value)} className={selectClass}>
            <option value="">Sin producto</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.is_published ? "" : " (no publicado)"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {mode === "ia" &&
        (aiEnabled ? (
          <div className="space-y-2">
            <Label htmlFor="composer-incoming">Lo que te escribió</Label>
            <Textarea
              id="composer-incoming"
              rows={3}
              maxLength={2000}
              value={incoming}
              onChange={(e) => setIncoming(e.target.value)}
              placeholder="Pegá acá el mensaje del cliente (ej.: «Hola, ¿el Omega sigue disponible? ¿Tiene papeles?»)"
            />
            <Button type="button" onClick={suggest} disabled={loading || incoming.trim().length < 2}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
              Sugerir respuesta
            </Button>
            {ai && (
              <div className="flex flex-wrap gap-2">
                {ai.replies.map((reply) => (
                  <Button key={reply.label} type="button" size="sm" variant={text === reply.text ? "default" : "outline"} onClick={() => setText(reply.text)}>
                    {reply.label}
                  </Button>
                ))}
              </div>
            )}
            {ai?.next_step && <p className="text-xs text-muted-foreground">Sugerencia: {ai.next_step}</p>}
          </div>
        ) : (
          <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">
            La IA no está conectada.{" "}
            <Link href="/admin/configuracion#ia" className="font-medium text-primary underline-offset-4 hover:underline">
              Conectala en Configuración
            </Link>{" "}
            o usá las plantillas.
          </p>
        ))}

      <div className="space-y-1.5">
        <Label htmlFor="composer-text">Mensaje (revisalo antes de mandarlo)</Label>
        <Textarea id="composer-text" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </div>

      <div className="flex flex-wrap gap-2">
        <CopyButton text={text} label="Copiar mensaje" size="default" />
        {wa && (
          <Button asChild variant="outline">
            <a href={wa} target="_blank" rel="noreferrer">
              <MessageCircle className="h-4 w-4" aria-hidden="true" /> Abrir WhatsApp con el mensaje
            </a>
          </Button>
        )}
        {ig && (
          <Button asChild variant="outline">
            <a
              href={ig}
              target="_blank"
              rel="noreferrer"
              onClick={() => {
                void navigator.clipboard?.writeText(text).catch(() => undefined);
              }}
            >
              <Instagram className="h-4 w-4" aria-hidden="true" /> Copiar y abrir Instagram
            </a>
          </Button>
        )}
      </div>
    </div>
  );
}
