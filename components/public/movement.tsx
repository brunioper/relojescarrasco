import { cn } from "@/lib/utils";

/**
 * Movimiento mecánico en línea fina (fondo del encabezado): ruedas que giran
 * lento y un volante que oscila, como el "latido" de un reloj automático.
 * Decorativo: aria-hidden. Con "reducir movimiento" queda quieto.
 */

/** Redondeo fijo: el servidor y el navegador deben generar el mismo SVG. */
const r2 = (n: number) => Math.round(n * 100) / 100;

function gearPath(cx: number, cy: number, r: number, teeth: number, depth: number): string {
  const points: string[] = [];
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const corners = [
      [a - step * 0.25, r - depth],
      [a - step * 0.12, r],
      [a + step * 0.12, r],
      [a + step * 0.25, r - depth],
    ] as const;
    for (const [ang, rad] of corners) {
      points.push(`${(cx + Math.cos(ang) * rad).toFixed(2)},${(cy + Math.sin(ang) * rad).toFixed(2)}`);
    }
  }
  return `M${points.join("L")}Z`;
}

function Wheel({
  cx,
  cy,
  r,
  teeth,
  spokes = 5,
  className,
}: {
  cx: number;
  cy: number;
  r: number;
  teeth: number;
  spokes?: number;
  className?: string;
}) {
  return (
    <g className={className} style={{ transformOrigin: `${cx}px ${cy}px` }}>
      <path d={gearPath(cx, cy, r, teeth, Math.max(4, r * 0.07))} />
      <circle cx={cx} cy={cy} r={r * 0.78} />
      <circle cx={cx} cy={cy} r={r * 0.2} />
      <circle cx={cx} cy={cy} r={r * 0.07} />
      {Array.from({ length: spokes }, (_, i) => {
        const a = (i * Math.PI * 2) / spokes;
        return (
          <line
            key={i}
            x1={r2(cx + Math.cos(a) * r * 0.2)}
            y1={r2(cy + Math.sin(a) * r * 0.2)}
            x2={r2(cx + Math.cos(a) * r * 0.78)}
            y2={r2(cy + Math.sin(a) * r * 0.78)}
          />
        );
      })}
    </g>
  );
}

export function MovementBackdrop({ className }: { className?: string }) {
  // Espiral del volante (hairspring).
  const spiral: string[] = [];
  for (let t = 0; t <= 6 * Math.PI * 2; t += 0.25) {
    const rad = 8 + t * 1.6;
    spiral.push(`${(560 + Math.cos(t) * rad).toFixed(1)},${(170 + Math.sin(t) * rad).toFixed(1)}`);
  }
  return (
    <svg
      viewBox="0 0 760 620"
      aria-hidden="true"
      // Trazo fijo en píxeles: se ve igual de nítido en el celular que en la compu.
      className={cn("movement pointer-events-none select-none", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
    >
      {/* Platina: círculo exterior y tornillos. */}
      <circle cx="380" cy="320" r="296" strokeWidth="0.75" />
      <circle cx="380" cy="320" r="284" strokeWidth="0.75" strokeDasharray="2 6" />
      {([[150, 120], [640, 430], [190, 520]] as const).map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="11" />
          <line x1={x - 8} y1={y} x2={x + 8} y2={y} />
        </g>
      ))}

      {/* Tren de ruedas. */}
      <Wheel cx={330} cy={330} r={150} teeth={72} spokes={5} className="gear-cw-slow" />
      <Wheel cx={512} cy={420} r={62} teeth={30} spokes={4} className="gear-ccw" />
      <Wheel cx={420} cy={180} r={48} teeth={24} spokes={4} className="gear-ccw-fast" />
      <Wheel cx={200} cy={470} r={40} teeth={20} spokes={3} className="gear-ccw" />

      {/* Volante con su espiral: oscila. */}
      <g className="balance-wheel" style={{ transformOrigin: "560px 170px" }}>
        <circle cx="560" cy="170" r="86" strokeWidth="1.25" />
        <circle cx="560" cy="170" r="80" strokeWidth="0.75" />
        {[0, 1, 2].map((i) => {
          const a = (i * Math.PI * 2) / 3;
          return <line key={i} x1="560" y1="170" x2={r2(560 + Math.cos(a) * 80)} y2={r2(170 + Math.sin(a) * 80)} />;
        })}
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI * 2) / 12;
          return <circle key={i} cx={r2(560 + Math.cos(a) * 83)} cy={r2(170 + Math.sin(a) * 83)} r="2.2" />;
        })}
      </g>
      <polyline points={spiral.join(" ")} strokeWidth="0.75" />

      {/* Puente del volante y rubíes. */}
      <path d="M480 260 Q560 300 650 250" strokeWidth="0.75" />
      {([[330, 330], [512, 420], [420, 180], [560, 170]] as const).map(([x, y]) => (
        <circle key={`j-${x}`} cx={x} cy={y} r="4" strokeWidth="1.25" />
      ))}
    </svg>
  );
}
