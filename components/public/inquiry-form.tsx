"use client";

import * as React from "react";
import Link from "next/link";
import { Instagram, Loader2, Lock, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { createInquiryAction } from "@/app/(public)/consulta-actions";
import { instagramDmUrl } from "@/lib/inquiry";
import { trackContact, trackLead, type TrackedProduct } from "@/lib/analytics";
import type { InquiryKind } from "@/types/supabase";

/**
 * Consulta guardada en el sitio: la persona deja su nombre y su WhatsApp
 * y el dueño le escribe (Panel → Consultas). Nada de copiar y pegar en
 * Instagram: pensado para que lo use cualquiera, también gente mayor.
 *
 * Campos grandes (texto de 18 px, sin zoom en iPhone), etiquetas
 * visibles y un solo botón.
 */

export const FIELD =
  "block w-full rounded-md border border-input bg-card px-4 text-lg text-foreground placeholder:text-muted-foreground/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const LABEL = "block text-base font-medium";
const HINT = "mt-1 text-sm text-muted-foreground";
export const SUBMIT =
  "inline-flex min-h-14 w-full items-center justify-center gap-2.5 rounded-md bg-primary px-6 text-lg font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-70";

/** Nombre + WhatsApp: los dos datos que hacen falta para responder. */
export function ContactFields({
  idPrefix,
  name,
  phone,
  onName,
  onPhone,
  autoFocus,
}: {
  idPrefix: string;
  name: string;
  phone: string;
  onName: (v: string) => void;
  onPhone: (v: string) => void;
  autoFocus?: boolean;
}) {
  return (
    <>
      <div>
        <label htmlFor={`${idPrefix}-nombre`} className={LABEL}>
          Tu nombre
        </label>
        <input
          id={`${idPrefix}-nombre`}
          name="name"
          value={name}
          onChange={(e) => onName(e.target.value)}
          required
          maxLength={100}
          autoComplete="name"
          autoFocus={autoFocus}
          className={cn(FIELD, "mt-1.5 h-13 min-h-13")}
        />
      </div>
      <div>
        <label htmlFor={`${idPrefix}-whatsapp`} className={LABEL}>
          Tu WhatsApp
        </label>
        <input
          id={`${idPrefix}-whatsapp`}
          name="phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => onPhone(e.target.value)}
          required
          maxLength={30}
          autoComplete="tel"
          placeholder="099 123 456"
          aria-describedby={`${idPrefix}-whatsapp-ayuda`}
          className={cn(FIELD, "mt-1.5 h-13 min-h-13 tabular")}
        />
        <p id={`${idPrefix}-whatsapp-ayuda`} className={HINT}>
          Te escribimos a este número.
        </p>
      </div>
    </>
  );
}

/** Junto al botón: para qué se usa el número (lo mismo que dice la política de privacidad). */
export function PrivacyNote() {
  return (
    <p className="flex items-start justify-center gap-2 text-center text-sm text-muted-foreground">
      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>
        Solo lo usamos para responderte. No lo compartimos.{" "}
        <Link href="/privacidad" className="underline underline-offset-4 hover:text-foreground">
          Privacidad
        </Link>
      </span>
    </p>
  );
}

/** Campo trampa: invisible para personas, los bots lo completan. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="absolute -left-[9999px] top-auto" aria-hidden="true">
      <label>
        No completar este campo
        <input type="text" tabIndex={-1} autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
      </label>
    </div>
  );
}

/** Confirmación clara de que la consulta llegó. */
export function InquiryDone({
  name,
  phone,
  detail,
  className,
  children,
}: {
  name: string;
  phone: string;
  detail?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const first = name.trim().split(/\s+/)[0];
  return (
    <div className={cn("text-center", className)} role="status" aria-live="polite">
      <span className="relative mx-auto flex h-16 w-16 items-center justify-center">
        <span className="ring-out absolute inset-0 rounded-full border border-gold" aria-hidden="true" />
        <span className="pop-in flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="check-draw" d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      </span>
      <p className="mt-5 font-serif text-3xl leading-tight">¡Listo{first ? `, ${first}` : ""}!</p>
      <p className="mx-auto mt-3 max-w-sm text-lg text-muted-foreground">
        Recibimos tu consulta{detail ? ` ${detail}` : ""}. Te vamos a escribir por WhatsApp al{" "}
        <span className="whitespace-nowrap font-medium text-foreground tabular">{phone.trim()}</span>.
      </p>
      {children}
    </div>
  );
}

/** Si no se pudo guardar: los canales de siempre, sin pasos raros. */
export function InquiryFallback({
  error,
  instagramUsername,
  whatsappNumber,
  message,
}: {
  error: string;
  instagramUsername: string | null;
  whatsappNumber?: string | null;
  message?: string | null;
}) {
  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/5 p-4 text-base" role="alert">
      <p className="font-medium">{error}</p>
      {(instagramUsername || whatsappNumber) && (
        <>
          <p className="mt-1 text-muted-foreground">Probá de nuevo o escribinos directamente:</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
            {whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}${message ? `?text=${encodeURIComponent(message)}` : ""}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                WhatsApp
              </a>
            )}
            {instagramUsername && (
              <a
                href={instagramDmUrl(instagramUsername, message)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"
              >
                <Instagram className="h-5 w-5" aria-hidden="true" />
                Instagram
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * Formulario completo: nombre, WhatsApp y un mensaje opcional (o
 * obligatorio, en Contacto). Se usa en la ficha (dentro del diálogo
 * "Quiero este reloj") y en Contacto.
 */
export function InquiryForm({
  kind,
  idPrefix,
  productId,
  productName,
  tracked,
  messageLabel = "¿Algo que quieras preguntar?",
  messagePlaceholder,
  messageRequired = false,
  submitLabel = "Enviar consulta",
  fallbackMessage,
  instagramUsername,
  whatsappNumber,
  autoFocus,
  onDone,
  onSent,
}: {
  kind: InquiryKind;
  idPrefix: string;
  productId?: string | null;
  productName?: string | null;
  tracked?: TrackedProduct;
  messageLabel?: string;
  messagePlaceholder?: string;
  messageRequired?: boolean;
  submitLabel?: string;
  /** Texto para Instagram/WhatsApp si no se pudo guardar la consulta. */
  fallbackMessage?: string | null;
  instagramUsername: string | null;
  whatsappNumber?: string | null;
  autoFocus?: boolean;
  onDone?: () => void;
  /** Aviso al contenedor cuando la consulta quedó guardada. */
  onSent?: () => void;
}) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // true si el servidor no pudo guardar: ahí se ofrecen Instagram/WhatsApp.
  const [failed, setFailed] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFailed(false);
    // Si falta algo, el cursor va directo a ese campo (guía de formularios del skill "cro").
    const focus = (field: string) => document.getElementById(`${idPrefix}-${field}`)?.focus();
    if (!name.trim()) {
      focus("nombre");
      return setError("Escribí tu nombre.");
    }
    if (phone.replace(/\D/g, "").length < 8) {
      focus("whatsapp");
      return setError("Revisá el número de WhatsApp (ej.: 099 123 456).");
    }
    if (messageRequired && !message.trim()) {
      focus("mensaje");
      return setError("Contanos qué necesitás.");
    }

    setSending(true);
    setError(null);
    const result = await createInquiryAction(
      { kind, product_id: productId ?? null, name, phone, message, website: honeypot },
      productName ?? null
    );
    setSending(false);
    if (!result.ok) {
      setFailed(true);
      return setError(result.error);
    }

    if (kind === "reloj") trackContact("formulario", tracked);
    else trackLead(`consulta-${kind}`);
    setDone(true);
    onSent?.();
  };

  if (done) {
    return (
      <InquiryDone name={name} phone={phone} detail={productName ? `por el ${productName}` : undefined} className="py-4">
        {onDone && (
          <button type="button" onClick={onDone} className={cn(SUBMIT, "mt-7 bg-transparent text-foreground shadow-none ring-1 ring-input hover:bg-accent")}>
            Seguir mirando
          </button>
        )}
      </InquiryDone>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="relative space-y-5">
      <Honeypot value={honeypot} onChange={setHoneypot} />
      <ContactFields idPrefix={idPrefix} name={name} phone={phone} onName={setName} onPhone={setPhone} autoFocus={autoFocus} />
      <div>
        <label htmlFor={`${idPrefix}-mensaje`} className={LABEL}>
          {messageLabel}
          {!messageRequired && <span className="font-normal text-muted-foreground"> (opcional)</span>}
        </label>
        <textarea
          id={`${idPrefix}-mensaje`}
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          required={messageRequired}
          maxLength={1000}
          rows={3}
          placeholder={messagePlaceholder}
          className={cn(FIELD, "mt-1.5 py-3")}
        />
      </div>

      {error && !failed && (
        <p className="text-base font-medium text-destructive" role="alert">
          {error}
        </p>
      )}
      {error && failed && (
        <InquiryFallback
          error={error}
          instagramUsername={instagramUsername}
          whatsappNumber={whatsappNumber}
          message={fallbackMessage ?? (message.trim() || null)}
        />
      )}

      <button type="submit" disabled={sending} className={SUBMIT}>
        {sending && <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />}
        {sending ? "Enviando…" : submitLabel}
      </button>
      <PrivacyNote />
    </form>
  );
}
