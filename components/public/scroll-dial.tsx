"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Esfera grande y decorativa cuyas agujas giran con el scroll. Se calcula
 * con JavaScript (funciona en Safari del iPhone, que no soporta animación
 * por scroll en CSS). Con "reducir movimiento" queda quieta a las 10:10.
 */
export function ScrollDial({ className }: { className?: string }) {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const hourRef = React.useRef<SVGGElement>(null);
  const minuteRef = React.useRef<SVGGElement>(null);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = svg.getBoundingClientRect();
      const vh = window.innerHeight;
      // 0 cuando la esfera entra por abajo, 1 cuando sale por arriba.
      const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)));
      // Hora: 60°; minutos: una vuelta completa en todo el recorrido.
      hourRef.current?.setAttribute("transform", `rotate(${-60 + progress * 60} 200 200)`);
      minuteRef.current?.setAttribute("transform", `rotate(${60 + progress * 360} 200 200)`);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const minuteTicks = Array.from({ length: 60 }, (_, i) => i);
  return (
    <svg
      ref={svgRef}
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
        const x = Math.round((200 + Math.sin(angle) * 138) * 100) / 100;
        const y = Math.round((200 - Math.cos(angle) * 138 + 9) * 100) / 100;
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
      {/* Hora: 60° en todo el recorrido. */}
      <g ref={hourRef} transform="rotate(-60 200 200)">
        <line x1="200" y1="214" x2="200" y2="112" strokeWidth="7" strokeLinecap="round" />
      </g>
      {/* Minutos: una vuelta en el mismo recorrido. */}
      <g ref={minuteRef} transform="rotate(60 200 200)">
        <line x1="200" y1="222" x2="200" y2="52" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="200" cy="200" r="7" fill="currentColor" stroke="none" />
    </svg>
  );
}
