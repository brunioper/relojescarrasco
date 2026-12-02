/**
 * Datos del negocio confirmados por el dueño (no salen de la base).
 *
 * 2026-12-02: "vendimos más de 100 relojes" (el registro de ventas del
 * panel es posterior, por eso cuenta menos). Si el registro supera este
 * número, se muestra el del registro.
 */
export const HISTORICAL_SOLD_MIN = 100;

/** Cantidad de vendidos para mostrar: el mayor entre el dato del dueño y el registro. */
export function soldToShow(registered: number): number {
  return Math.max(HISTORICAL_SOLD_MIN, registered);
}
