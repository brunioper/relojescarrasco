import { cn } from "@/lib/utils";

/**
 * Iconografía de relojería, en línea fina (mismo trazo que la micrografía).
 * Todos son decorativos (aria-hidden): el texto de al lado dice lo mismo.
 */

type IconProps = { className?: string };

const base = (className?: string) =>
  cn("h-6 w-6 shrink-0", className);

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Esfera con índices y agujas a las 10:10. */
export function DialIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <circle cx="12" cy="12" r="9.25" />
      {Array.from({ length: 12 }, (_, i) => (
        <line
          key={i}
          x1="12"
          y1={i % 3 === 0 ? 3.9 : 4.4}
          x2="12"
          y2="5.4"
          transform={`rotate(${i * 30} 12 12)`}
          strokeWidth={i % 3 === 0 ? 1.25 : 0.75}
        />
      ))}
      <line x1="12" y1="12" x2="8.6" y2="9.2" />
      <line x1="12" y1="12" x2="16.4" y2="8.2" />
      <circle cx="12" cy="12" r="0.6" fill="currentColor" />
    </svg>
  );
}

/** Lupa de relojero con retícula (verificación). */
export function LoupeIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M10 6.8v6.4M6.8 10h6.4" strokeWidth={0.75} />
      <path d="M14.8 14.8 20.5 20.5" strokeWidth={2} />
    </svg>
  );
}

/** Rueda del movimiento (funcionamiento). */
export function GearIcon({ className }: IconProps) {
  const teeth = 12;
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <circle cx="12" cy="12" r="6.2" />
      <circle cx="12" cy="12" r="2.2" />
      {Array.from({ length: teeth }, (_, i) => (
        <line key={i} x1="12" y1="3.2" x2="12" y2="5.8" transform={`rotate(${(360 / teeth) * i} 12 12)`} />
      ))}
      {[0, 120, 240].map((a) => (
        <line key={a} x1="12" y1="9.8" x2="12" y2="6.2" transform={`rotate(${a} 12 12)`} strokeWidth={0.75} />
      ))}
    </svg>
  );
}

/** Corona estriada (cuerda). */
export function CrownIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <rect x="4" y="8" width="10" height="8" rx="1.5" />
      {[6.5, 9, 11.5].map((x) => (
        <line key={x} x1={x} y1="8.5" x2={x} y2="15.5" strokeWidth={0.75} />
      ))}
      <path d="M14 10.5h4.5M14 13.5h4.5M18.5 9.5v5" />
    </svg>
  );
}

/** Certificado con sello (garantía por escrito). */
export function CertificateIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <path d="M5 3.5h10.5L19 7v13.5H5z" />
      <path d="M15.5 3.5V7H19" />
      <path d="M8 9h7M8 11.5h7M8 14h3.5" strokeWidth={0.75} />
      <circle cx="15" cy="16.8" r="2.1" />
      <path d="m14 18.6-.6 2.4 1.6-.9 1.6.9-.6-2.4" strokeWidth={0.75} />
    </svg>
  );
}

/** Ojo con retícula (lo ves en persona). */
export function ViewIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={base(className)} {...stroke}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 7.6v1.2M12 15.2v1.2M7.6 12h1.2M15.2 12h1.2" strokeWidth={0.75} />
    </svg>
  );
}
