import type { Metadata } from "next";
import { getPublicSettings } from "@/services/settings";
import { isMetaPixelEnabled } from "@/components/public/meta-pixel";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Política de privacidad",
  robots: { index: true },
};

export default async function PrivacyPage() {
  const settings = await getPublicSettings();
  const pixelEnabled = isMetaPixelEnabled();

  return (
    <div className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="font-serif text-[2.3rem] leading-[1.02] md:text-6xl">Política de privacidad</h1>
      <div className="mt-8 space-y-4 text-sm leading-relaxed text-muted-foreground">
        <p className="whitespace-pre-line">{settings.privacyText}</p>
        <h2 className="pt-4 font-serif text-lg text-foreground">Datos que recopilamos</h2>
        <p>
          Solo recopilamos los datos que nos proporcionás voluntariamente al contactarnos (nombre,
          teléfono, email) y los estrictamente necesarios para concretar una compra o venta.
          {pixelEnabled
            ? " Además usamos el píxel de Meta (Instagram y Facebook) para medir de forma agregada qué páginas se visitan y mejorar nuestra publicidad; podés limitarlo desde la configuración de anuncios de tu cuenta de Instagram o Facebook, o desde tu navegador."
            : " No usamos cookies de seguimiento publicitario."}
        </p>
        <h2 className="pt-4 font-serif text-lg text-foreground">Uso y conservación</h2>
        <p>
          Usamos tus datos únicamente para responder consultas y gestionar operaciones. No los
          compartimos con terceros ni los usamos para envíos masivos. Podés solicitar la eliminación de
          tus datos escribiéndonos por cualquiera de nuestros canales de contacto.
        </p>
      </div>
    </div>
  );
}
