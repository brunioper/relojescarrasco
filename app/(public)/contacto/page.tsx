import type { Metadata } from "next";
import { Instagram, Mail, MapPin, MessageCircle } from "lucide-react";
import { getPublicSettings } from "@/services/settings";
import { InquiryForm } from "@/components/public/inquiry-form";
import { instagramUsernameFromUrl } from "@/lib/inquiry";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contactá a Relojes Carrasco por Instagram, WhatsApp o email. Local en Carrasco, Montevideo.",
  alternates: { canonical: "/contacto" },
};

export default async function ContactPage() {
  const settings = await getPublicSettings();

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 sm:px-6 md:pt-14">
      <p className="font-mono text-[0.7rem] uppercase tracking-[0.2em] text-muted-foreground">
        Atención personal
      </p>
      <h1 className="mt-3 font-serif text-[2.6rem] leading-[1] md:text-7xl">Contacto</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">
        Dejanos tu nombre y tu WhatsApp y te escribimos nosotros. Respondemos consultas sobre relojes
        del catálogo, tasaciones y compras.
      </p>

      <div className="mt-10 grid gap-10 md:grid-cols-2">
        <div className="space-y-4">
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-sm border p-5 transition-colors hover:bg-accent"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Instagram className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-medium">Instagram</p>
                <p className="text-base text-muted-foreground">Mensaje directo y relojes recién llegados</p>
              </div>
            </a>
          )}
          {settings.whatsappNumber && (
            <a
              href={`https://wa.me/${settings.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-sm border p-5 transition-colors hover:bg-accent"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#25D366]/10 text-[#1fb958]">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-medium">WhatsApp</p>
                <p className="text-base text-muted-foreground">Mensaje directo</p>
              </div>
            </a>
          )}
          {settings.contactEmail && (
            <a
              href={`mailto:${settings.contactEmail}`}
              className="flex items-center gap-4 rounded-sm border p-5 transition-colors hover:bg-accent"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-medium">Email</p>
                <p className="text-base text-muted-foreground">{settings.contactEmail}</p>
              </div>
            </a>
          )}
          {settings.address && (
            <div className="flex items-center gap-4 rounded-sm border p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-lg font-medium">Ubicación</p>
                <p className="text-base text-muted-foreground">{settings.address}</p>
              </div>
            </div>
          )}
        </div>

        <div className="order-first rounded-sm border bg-card p-6 md:order-last md:p-8">
          <h2 className="font-serif text-2xl">Envianos tu consulta</h2>
          <p className="mt-2 text-base text-muted-foreground">
            Queda guardada y te respondemos por WhatsApp.
          </p>
          <div className="mt-6">
            <InquiryForm
              kind="contacto"
              idPrefix="contacto"
              messageLabel="Tu consulta"
              messageRequired
              messagePlaceholder="Contanos qué reloj te interesa o qué necesitás…"
              instagramUsername={instagramUsernameFromUrl(settings.instagramUrl)}
              whatsappNumber={settings.whatsappNumber}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
