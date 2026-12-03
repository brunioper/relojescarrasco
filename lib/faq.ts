/**
 * Preguntas de quien compra un reloj. Se usan en /autenticidad-y-garantia
 * (con JSON-LD de FAQPage) y, las primeras, en cada ficha de reloj.
 * Solo afirman lo que el negocio confirmó (envíos a todo el país, sin
 * prometer costos ni plazos).
 */
export const BUYER_FAQ = [
  {
    q: "¿Los relojes son originales?",
    a: "Sí. Revisamos cada reloj antes de publicarlo: verificamos la referencia, el número de serie y el estado del movimiento, y descartamos las piezas que no cumplen nuestro estándar.",
  },
  {
    q: "¿Puedo ver el reloj antes de comprarlo?",
    a: "Sí. Coordinamos una visita en Carrasco, Montevideo, para que lo veas y lo pruebes en persona antes de decidir.",
  },
  {
    q: "¿Qué garantía tienen los relojes?",
    a: "Cada reloj se entrega revisado, en funcionamiento y con garantía por escrito. El plazo y las condiciones dependen de cada pieza: te los confirmamos antes de la compra y quedan detallados en el comprobante.",
  },
  {
    q: "¿Hacen envíos?",
    a: "Sí, enviamos a todo el país. Si preferís, también lo podés ver y retirar en persona en Carrasco, Montevideo.",
  },
  {
    q: "¿En qué moneda están los precios?",
    a: "Los precios se publican en dólares americanos. Cuando se muestra un importe en pesos uruguayos, es una conversión aproximada de referencia.",
  },
  {
    q: "¿Compran relojes?",
    a: "Sí, compramos relojes. Podés contarnos qué reloj tenés desde la página «Vendé tu reloj».",
  },
] as const;
