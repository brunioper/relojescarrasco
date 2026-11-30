"use client";

import * as React from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";
import { createWishRequestAction } from "@/app/(public)/catalogo/actions";
import { trackLead } from "@/lib/analytics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * "Avisame cuando llegue": la persona deja marca, modelo y cómo avisarle.
 * Queda guardado en el CRM del panel y, cuando entra un reloj que
 * coincide, aparece en su ficha con el mensaje listo para mandar.
 */
export function WishForm({
  defaultBrand,
  defaultOpen = false,
  id = "avisame",
}: {
  defaultBrand?: string;
  defaultOpen?: boolean;
  id?: string;
}) {
  const [open, setOpen] = React.useState(defaultOpen);
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSending(true);
    setError(null);
    const result = await createWishRequestAction({
      full_name: fd.get("full_name"),
      phone: fd.get("phone"),
      instagram_username: fd.get("instagram_username"),
      brand: fd.get("brand"),
      model: fd.get("model"),
      max_price_usd: fd.get("max_price_usd"),
      notes: fd.get("notes"),
      website: fd.get("website") ?? "",
    });
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    trackLead("avisame");
    setDone(true);
  };

  if (done) {
    return (
      <div id={id} className="flex items-start gap-3 rounded-sm border bg-muted/30 p-6 text-left" role="status">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" aria-hidden="true" />
        <div>
          <p className="text-lg font-medium">Listo, te avisamos</p>
          <p className="mt-1 text-base text-muted-foreground">
            Cuando entre un reloj así, te escribimos antes de publicarlo en Instagram.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div id={id} className="rounded-sm border p-6 text-left">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <BellRing className="mt-1 h-5 w-5 shrink-0 text-gold-deep" aria-hidden="true" />
          <div>
            <p className="text-lg font-medium">¿Buscás un modelo que no está?</p>
            <p className="mt-1 text-base text-muted-foreground">
              Dejanos cuál y te avisamos cuando llegue. Sin compromiso.
            </p>
          </div>
        </div>
        {!open && (
          <Button size="lg" variant="outline" onClick={() => setOpen(true)}>
            Avisame cuando llegue
          </Button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-brand`}>Marca *</Label>
            <Input id={`${id}-brand`} name="brand" required maxLength={100} defaultValue={defaultBrand ?? ""} placeholder="Rolex, Omega, Tudor…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-model`}>Modelo o referencia</Label>
            <Input id={`${id}-model`} name="model" maxLength={150} placeholder="Submariner, Speedmaster…" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-price`}>Presupuesto máximo (US$, opcional)</Label>
            <Input id={`${id}-price`} name="max_price_usd" type="number" min="1" step="1" inputMode="numeric" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-notes`}>Algún detalle (opcional)</Label>
            <Input id={`${id}-notes`} name="notes" maxLength={500} placeholder="Color de esfera, tamaño, con papeles…" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor={`${id}-name`}>Tu nombre *</Label>
            <Input id={`${id}-name`} name="full_name" required maxLength={120} autoComplete="name" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-phone`}>WhatsApp</Label>
            <Input id={`${id}-phone`} name="phone" type="tel" inputMode="tel" maxLength={40} autoComplete="tel" placeholder="099 123 456" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-ig`}>o tu Instagram</Label>
            <Input id={`${id}-ig`} name="instagram_username" maxLength={60} placeholder="@usuario" />
          </div>
          {/* Campo trampa para bots: oculto para personas y lectores de pantalla. */}
          <div className="hidden" aria-hidden="true">
            <label>
              No completar
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          {error && (
            <p className="text-sm text-destructive sm:col-span-2" role="alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" size="lg" disabled={sending}>
              {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Avisame
            </Button>
            <p className="text-sm text-muted-foreground">Usamos tus datos solo para avisarte de este reloj.</p>
          </div>
        </form>
      )}
    </div>
  );
}
