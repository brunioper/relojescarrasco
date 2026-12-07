import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter_Tight } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { getPublicSettings } from "@/services/settings";
import { siteUrl } from "@/lib/site";
import "./globals.css";

// Tipografía suiza: una grotesca tipo Helvetica (Inter Tight) para todo y
// una mono para la "micrografía" (referencias, medidas, índices), como la
// impresión fina de una esfera.
const sans = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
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
  // Solo letras y números (el código que da Meta); cualquier otra cosa se ignora.
  const rawVerification = process.env.META_DOMAIN_VERIFICATION?.trim() ?? "";
  const metaDomainVerification = /^[a-z0-9]{10,64}$/i.test(rawVerification) ? rawVerification : null;

  return {
    metadataBase: new URL(siteUrl(settings.siteUrl)),
    title: {
      default: settings.seoTitle || settings.businessName,
      template: `%s — ${settings.businessName}`,
    },
    description: settings.seoDescription,
    // Verificación del dominio en Meta (Business Manager → Dominios → etiqueta meta).
    ...(metaDomainVerification ? { other: { "facebook-domain-verification": metaDomainVerification } } : {}),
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
    <html lang="es-UY" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
