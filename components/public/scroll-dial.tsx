import { cn } from "@/lib/utils";

/**
 * Esfera grande y decorativa cuyas agujas giran con el scroll (animación
 * por scroll solo con CSS: .scroll-hand-* en globals.css). En navegadores
 * sin soporte o con "reducir movimiento" queda quieta a las 10:10.
 */
export function ScrollDial({ className }: { className?: string }) {
  const minuteTicks = Array.from({ length: 60 }, (_, i) => i);
  return (
    <svg
      viewBox="0 0 400 400"
      aria-hidden="true"
      className={cn("pointer-events-none select-none", className)}
      fill="none"
      stroke="currentColor"
    >
      <circle cx="200" cy="200" r="196" strokeWidth="1" />
      <circle cx="200" cy="200" r="172" strokeWidth="0.5" />
      {minuteTicks.map((i) => {
        const hour = i % 5 === 0;
        return (
          <line
            key={i}
            x1="200"
            y1={hour ? 12 : 16}
            x2="200"
            y2={hour ? 40 : 26}
            strokeWidth={hour ? 3 : 0.75}
            transform={`rotate(${i * 6} 200 200)`}
          />
        );
      })}
      {[12, 3, 6, 9].map((n, i) => {
        const angle = (i * 90 * Math.PI) / 180;
        const x = 200 + Math.sin(angle) * 138;
        const y = 200 - Math.cos(angle) * 138 + 9;
        return (
          <text
            key={n}
            x={x}
            y={y}
            textAnchor="middle"
            fill="currentColor"
            stroke="none"
            className="font-mono"
            fontSize="22"
            letterSpacing="1"
          >
            {String(n).padStart(2, "0")}
          </text>
        );
      })}
      <text x="200" y="262" textAnchor="middle" fill="currentColor" stroke="none" className="font-mono" fontSize="9" letterSpacing="3">
        CARRASCO · MONTEVIDEO
      </text>
      {/* Hora: gira 1 vuelta en todo el recorrido. */}
      <g className="scroll-hand-hour" style={{ transformOrigin: "200px 200px", transform: "rotate(-60deg)" }}>
        <line x1="200" y1="214" x2="200" y2="112" strokeWidth="7" strokeLinecap="round" />
      </g>
      {/* Minutos: 12 vueltas en el mismo recorrido. */}
      <g className="scroll-hand-minute" style={{ transformOrigin: "200px 200px", transform: "rotate(60deg)" }}>
        <line x1="200" y1="222" x2="200" y2="52" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="200" cy="200" r="7" fill="currentColor" stroke="none" />
    </svg>
  );
}
