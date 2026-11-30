import { AlertTriangle } from "lucide-react";

/** Se muestra si todavía no se aplicó la actualización de la base de la Etapa 4. */
export function CrmSetupNotice() {
  return (
    <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
      <p className="flex items-center gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        Falta un paso para activar el CRM (2 minutos)
      </p>
      <ol className="list-decimal space-y-1 pl-5">
        <li>
          Abrí el archivo <code>supabase/produccion/etapa-4-crm.sql</code> del repositorio y copiá todo su contenido.
        </li>
        <li>
          Supabase → tu proyecto → <strong>SQL Editor</strong> → <strong>New query</strong> → pegá → <strong>Run</strong>.
        </li>
        <li>Abajo tienen que aparecer 3 filas. Recargá esta página.</li>
      </ol>
      <p>No borra nada: agrega columnas a los clientes y dos tablas nuevas. Mientras tanto, los clientes siguen en «Clientes y proveedores».</p>
    </section>
  );
}
