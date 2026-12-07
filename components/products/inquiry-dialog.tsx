"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { InquiryForm } from "@/components/public/inquiry-form";
import { cn } from "@/lib/utils";
import { usePromoPriceLabel } from "@/components/public/promo";
import type { PromoProduct } from "@/lib/promo";
import type { TrackedProduct } from "@/lib/analytics";

/**
 * "Quiero este reloj": abre un formulario corto (nombre + WhatsApp) que
 * queda guardado en el panel. En el celular sube desde abajo como una
 * hoja, con los campos grandes.
 */
export function InquiryDialog({
  productId,
  productName,
  priceLabel,
  priceProduct,
  imageUrl,
  tracked,
  fallbackMessage,
  instagramUsername,
  whatsappNumber,
  label = "Quiero este reloj",
  className,
  children,
}: {
  productId: string;
  productName: string;
  priceLabel?: string;
  /** Para mostrar el precio de promoción si hay una vigente. */
  priceProduct?: PromoProduct;
  imageUrl?: string | null;
  tracked: TrackedProduct;
  fallbackMessage: string;
  instagramUsername: string | null;
  whatsappNumber?: string | null;
  label?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  const promoLabel = usePromoPriceLabel(priceProduct ?? { id: "", category: "", price_usd: null });
  // Al cerrar se reinicia el formulario (key nueva).
  const [round, setRound] = React.useState(0);
  const headingRef = React.useRef<HTMLDivElement>(null);
  const [sent, setSent] = React.useState(false);

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (!value) {
          setRound((n) => n + 1);
          setSent(false);
        }
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "shine inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-md bg-primary px-6 text-base font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            className
          )}
        >
          {children}
          {label}
        </button>
      </DialogTrigger>
      <DialogContent
        // En el celular no se abre el teclado de golpe: primero se ve el reloj.
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          headingRef.current?.focus();
        }}
        className={cn(
          "max-h-[92dvh] gap-0 p-0",
          // Celular: hoja desde abajo. Compu: ventana centrada.
          "bottom-0 top-auto max-w-none translate-y-0 rounded-t-2xl border-x-0 border-b-0 sm:bottom-auto sm:top-[50%] sm:max-w-lg sm:translate-y-[-50%] sm:rounded-lg sm:border"
        )}
      >
        <div ref={headingRef} tabIndex={-1} className="flex items-center gap-4 border-b px-5 py-4 pr-12 outline-none sm:px-7">
          {imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl} alt="" className="h-16 w-14 shrink-0 rounded-sm bg-muted object-cover" />
          )}
          <div className="min-w-0">
            <p className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-muted-foreground">Consulta</p>
            <DialogTitle className="mt-0.5 text-lg font-medium leading-snug">{productName}</DialogTitle>
            {(promoLabel ?? priceLabel) && <p className="text-base text-muted-foreground tabular">{promoLabel ?? priceLabel}</p>}
          </div>
        </div>
        <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-5 sm:px-7 sm:pb-7">
          <DialogDescription className={sent ? "sr-only" : "mb-5 text-base text-muted-foreground"}>
            Dejanos tu nombre y tu WhatsApp y te escribimos nosotros.
          </DialogDescription>
          <InquiryForm
            key={round}
            kind="reloj"
            idPrefix="consulta-reloj"
            productId={productId}
            productName={productName}
            tracked={tracked}
            messagePlaceholder="Ej.: ¿Lo puedo ver en persona?"
            submitLabel="Quiero que me escriban"
            fallbackMessage={fallbackMessage}
            instagramUsername={instagramUsername}
            whatsappNumber={whatsappNumber}
            onSent={() => setSent(true)}
            onDone={() => {
              setOpen(false);
              setRound((n) => n + 1);
              setSent(false);
            }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
