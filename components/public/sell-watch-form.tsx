"use client";

import * as React from "react";
import { Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trackLead } from "@/lib/analytics";
import { createInquiryAction } from "@/app/(public)/consulta-actions";
import {
  ContactFields,
  Honeypot,
  InquiryDone,
  InquiryFallback,
  PrivacyNote,
  SUBMIT,
} from "@/components/public/inquiry-form";
import {
  SELL_CONDITIONS,
  buildSellWatchMessage,
  validateSellWatch,
  type SellWatchInput,
} from "@/lib/sell-watch";

const EMPTY: SellWatchInput = {
  name: "",
  brand: "",
  model: "",
  reference: "",
  year: "",
  condition: "",
  hasBox: false,
  hasPapers: false,
  comments: "",
};

/**
 * Formulario "Vendé tu reloj": guarda los datos del reloj y el WhatsApp
 * de la persona en Panel → Consultas. Las fotos se piden después, en la
 * conversación de WhatsApp (sin copiar y pegar nada).
 */
export function SellWatchForm({
  instagramUsername,
  whatsappNumber,
}: {
  instagramUsername: string | null;
  whatsappNumber: string;
}) {
  const [form, setForm] = React.useState<SellWatchInput>(EMPTY);
  const [phone, setPhone] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const set = <K extends keyof SellWatchInput>(key: K, value: SellWatchInput[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFailed(false);
    const problem = validateSellWatch(form);
    if (problem) return setError(problem);
    if (phone.replace(/\D/g, "").length < 8) return setError("Revisá el número de WhatsApp (ej.: 099 123 456).");

    setError(null);
    setSending(true);
    const result = await createInquiryAction({
      kind: "vender",
      name: form.name,
      phone,
      message: buildSellWatchMessage(form, { photosLine: false }),
      website: honeypot,
    });
    setSending(false);
    if (!result.ok) {
      setFailed(true);
      return setError(result.error);
    }
    trackLead("vende-tu-reloj");
    setDone(true);
  };

  if (done) {
    return (
      <InquiryDone name={form.name} phone={phone} detail={`por tu ${form.brand.trim()}`} className="py-6">
        <p className="mx-auto mt-3 max-w-sm text-base text-muted-foreground">
          Cuando te escribamos, mandanos unas fotos del reloj por ahí.
        </p>
      </InquiryDone>
    );
  }

  return (
    <form className="relative space-y-5" noValidate onSubmit={submit}>
      <Honeypot value={honeypot} onChange={setHoneypot} />

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="vender-marca" className="text-base">
            Marca
          </Label>
          <Input
            id="vender-marca"
            value={form.brand}
            onChange={(e) => set("brand", e.target.value)}
            maxLength={60}
            placeholder="Ej.: Omega"
            required
            className="h-11 text-base md:text-base"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vender-modelo" className="text-base">
            Modelo
          </Label>
          <Input
            id="vender-modelo"
            value={form.model}
            onChange={(e) => set("model", e.target.value)}
            maxLength={80}
            placeholder="Ej.: Seamaster"
            required
            className="h-11 text-base md:text-base"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vender-referencia" className="text-base">
            Referencia <span className="font-normal text-muted-foreground">(si la sabés)</span>
          </Label>
          <Input
            id="vender-referencia"
            value={form.reference}
            onChange={(e) => set("reference", e.target.value)}
            maxLength={40}
            className="h-11 text-base md:text-base"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="vender-anio" className="text-base">
            Año aproximado <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Input
            id="vender-anio"
            value={form.year}
            onChange={(e) => set("year", e.target.value)}
            inputMode="numeric"
            maxLength={12}
            className="h-11 text-base md:text-base"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="vender-estado" className="text-base">
          Estado
        </Label>
        <select
          id="vender-estado"
          value={form.condition}
          onChange={(e) => set("condition", e.target.value)}
          className="h-11 w-full rounded-md border border-input bg-card px-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Elegí una opción</option>
          {SELL_CONDITIONS.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="text-base font-medium">¿Qué conservás?</legend>
        <div className="mt-2 flex flex-wrap gap-x-8 gap-y-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-base">
            <input
              type="checkbox"
              checked={form.hasBox}
              onChange={(e) => set("hasBox", e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
            Caja original
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-base">
            <input
              type="checkbox"
              checked={form.hasPapers}
              onChange={(e) => set("hasPapers", e.target.checked)}
              className="h-5 w-5 accent-[var(--primary)]"
            />
            Papeles
          </label>
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor="vender-comentarios" className="text-base">
          Comentarios <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Textarea
          id="vender-comentarios"
          value={form.comments}
          onChange={(e) => set("comments", e.target.value)}
          maxLength={600}
          rows={4}
          placeholder="Historia del reloj, último service, precio que tenés en mente…"
          className="text-base md:text-base"
        />
      </div>

      <fieldset className="space-y-5 border-t pt-6">
        <legend className="float-left mb-1 w-full font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
          Tus datos
        </legend>
        <ContactFields
          idPrefix="vender"
          name={form.name}
          phone={phone}
          onName={(v) => set("name", v)}
          onPhone={setPhone}
        />
      </fieldset>

      {error && !failed && (
        <p role="alert" className="rounded-md bg-destructive/10 px-4 py-3 text-base text-destructive">
          {error}
        </p>
      )}
      {error && failed && (
        <InquiryFallback
          error={error}
          instagramUsername={instagramUsername}
          whatsappNumber={whatsappNumber || null}
          message={buildSellWatchMessage(form)}
        />
      )}

      <button type="submit" disabled={sending} className={SUBMIT}>
        {sending && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
        {sending ? "Enviando…" : "Enviar datos del reloj"}
      </button>
      <p className="text-sm text-muted-foreground">
        Te escribimos por WhatsApp y ahí nos mandás las fotos.
      </p>
      <PrivacyNote />
    </form>
  );
}
