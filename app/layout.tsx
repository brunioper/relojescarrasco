import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { getPublicSettings } from "@/services/settings";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Tipografía: serif editorial para títulos, sans precisa para el texto y
// mono para datos técnicos (referencias, medidas, precios), como en una esfera.
const sans = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

const display = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

const mono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});

// Color de la barra del navegador en el celular, igual al fondo del encabezado.
export const viewport: Viewport = {
  themeColor: "#fcfcfc",
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();

  return {
    metadataBase: new URL(siteUrl(settings.siteUrl)),
    title: {
      default: settings.seoTitle || settings.businessName,
      template: `%s — ${settings.businessName}`,
    },
    description: settings.seoDescription,
    openGraph: {
      type: "website",
      locale: "es_UY",
      siteName: settings.businessName,
    },
    twitter: {
      card: "summary_large_image",
    },
    // Los despliegues de prueba (Preview) no deben indexarse.
    ...(process.env.VERCEL_ENV === "preview" ? { robots: { index: false, follow: false } } : {}),
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-UY" className={`${sans.variable} ${display.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
