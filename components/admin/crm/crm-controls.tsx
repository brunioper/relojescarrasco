"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellRing, CalendarClock, Check, Copy, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  addInteractionAction,
  deleteInteractionAction,
  saveCrmCustomerAction,
  saveWishAction,
  setFollowUpAction,
  setStageAction,
  setWishStatusAction,
} from "@/app/admin/clientes/actions";
import { CRM_STAGES, CUSTOMER_SOURCES, INTERACTION_KINDS } from "@/lib/crm";
import { todayMontevideo } from "@/lib/formatting/date";
import type { CrmStage } from "@/types/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";

function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Botón para copiar un texto (mensajes, plantillas). */
export function CopyButton({ text, label = "Copiar", size = "sm" }: { text: string; label?: string; size?: "sm" | "default" }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      toast.success("Copiado. Pegalo en el chat.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("No se pudo copiar. Seleccioná el texto y copialo a mano.");
    }
  };
  return (
    <Button type="button" variant="outline" size={size} onClick={copy}>
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      {label}
    </Button>
  );
}

// ------------------------------------------------------------
// Cliente: alta y edición
// ------------------------------------------------------------

export type CustomerFormValues = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  instagram_username: string | null;
  stage: CrmStage;
  source: string | null;
  interests: string | null;
  notes: string | null;
};

export function CrmCustomerDialog({ customer }: { customer?: CustomerFormValues }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    const result = await saveCrmCustomerAction(customer?.id ?? null, {
      full_name: fd.get("full_name"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      instagram_username: fd.get("instagram_username"),
      stage: fd.get("stage"),
      source: fd.get("source"),
      interests: fd.get("interests"),
      notes: fd.get("notes"),
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(customer ? "Cliente actualizado." : "Cliente creado.");
    setOpen(false);
    if (customer) router.refresh();
    else router.push(`/admin/clientes/${result.data.id}`);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customer ? (
          <Button variant="outline" size="sm">
            <Pencil className="h-4 w-4" aria-hidden="true" /> Editar
          </Button>
        ) : (
          <Button size="sm">
            <Plus className="h-4 w-4" aria-hidden="true" /> Nuevo cliente
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{customer ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="crm-name">Nombre *</Label>
            <Input id="crm-name" name="full_name" required minLength={2} defaultValue={customer?.full_name ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crm-phone">Teléfono / WhatsApp</Label>
            <Input id="crm-phone" name="phone" inputMode="tel" placeholder="099 123 456" defaultValue={customer?.phone ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crm-ig">Instagram</Label>
            <Input id="crm-ig" name="instagram_username" placeholder="@usuario" defaultValue={customer?.instagram_username ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crm-email">Email</Label>
            <Input id="crm-email" name="email" type="email" defaultValue={customer?.email ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="crm-source">¿Cómo llegó?</Label>
            <select id="crm-source" name="source" defaultValue={customer?.source ?? ""} className={selectClass}>
              <option value="">—</option>
              {CUSTOMER_SOURCES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="crm-stage">Etapa</Label>
            <select id="crm-stage" name="stage" defaultValue={customer?.stage ?? "nuevo"} className={selectClass}>
              {CRM_STAGES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label} — {s.hint}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="crm-interests">Intereses</Label>
            <Input
              id="crm-interests"
              name="interests"
              placeholder="Ej.: Omega Seamaster, cajas de 40 mm, presupuesto hasta US$ 4.000"
              defaultValue={customer?.interests ?? ""}
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="crm-notes">Notas internas</Label>
            <Textarea id="crm-notes" name="notes" rows={3} defaultValue={customer?.notes ?? ""} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ------------------------------------------------------------
// Etapa
// ------------------------------------------------------------

export function StageSelect({ customerId, stage, disabled }: { customerId: string; stage: CrmStage; disabled?: boolean }) {
  const router = useRouter();
  const [value, setValue] = React.useState(stage);
  const [saving, setSaving] = React.useState(false);

  const change = async (next: CrmStage) => {
    const previous = value;
    setValue(next);
    setSaving(true);
    const result = await setStageAction(customerId, next);
    setSaving(false);
    if (!result.ok) {
      setValue(previous);
      toast.error(result.error);
      return;
    }
    router.refresh();
  };

  return (
    <select
      aria-label="Etapa del cliente"
      value={value}
      disabled={disabled || saving}
      onChange={(e) => void change(e.target.value as CrmStage)}
      className={`${selectClass} w-auto font-medium`}
    >
      {CRM_STAGES.map((s) => (
        <option key={s.value} value={s.value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

// ------------------------------------------------------------
// Próximo seguimiento
// ------------------------------------------------------------

export function FollowUpEditor({
  customerId,
  date,
  note,
}: {
  customerId: string;
  date: string | null;
  note: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = React.useState(date ?? "");
  const [text, setText] = React.useState(note ?? "");
  const [saving, setSaving] = React.useState(false);
  const today = todayMontevideo();

  const save = async (nextDate: string, nextNote = text) => {
    setSaving(true);
    const result = await setFollowUpAction(customerId, { date: nextDate, note: nextNote });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setValue(nextDate);
    if (!nextDate) setText("");
    toast.success(nextDate ? "Seguimiento agendado." : "Seguimiento quitado.");
    router.refresh();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Mañana", days: 1 },
          { label: "En 3 días", days: 3 },
          { label: "En 1 semana", days: 7 },
          { label: "En 1 mes", days: 30 },
        ].map((option) => (
          <Button
            key={option.days}
            type="button"
            variant="outline"
            size="sm"
            disabled={saving}
            onClick={() => void save(addDays(today, option.days))}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
        <Input type="date" aria-label="Fecha del seguimiento" value={value} min={today} onChange={(e) => setValue(e.target.value)} />
        <Input
          aria-label="Qué hay que hacer"
          placeholder="Qué hay que hacer (ej.: mandarle fotos del Tudor)"
          value={text}
          maxLength={300}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="button" disabled={saving || !value} onClick={() => void save(value)}>
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CalendarClock className="h-4 w-4" aria-hidden="true" />}
          Agendar
        </Button>
      </div>
      {date && (
        <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={() => void save("", "")}>
          <X className="h-4 w-4" aria-hidden="true" /> Quitar seguimiento (ya está hecho)
        </Button>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// Registrar una interacción
// ------------------------------------------------------------

export function InteractionForm({
  customerId,
  products,
}: {
  customerId: string;
  products: { id: string; name: string }[];
}) {
  const router = useRouter();
  const formRef = React.useRef<HTMLFormElement>(null);
  const [saving, setSaving] = React.useState(false);
  const today = todayMontevideo();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    const followDays = Number(fd.get("follow_days") || 0);
    const result = await addInteractionAction(customerId, {
      kind: fd.get("kind"),
      body: fd.get("body"),
      occurred_on: fd.get("occurred_on") === today ? "" : fd.get("occurred_on"),
      product_id: fd.get("product_id") || null,
      follow_up_on: followDays > 0 ? addDays(today, followDays) : null,
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Guardado en el historial.");
    formRef.current?.reset();
    router.refresh();
  };

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <select name="kind" aria-label="Tipo" defaultValue="mensaje" className={selectClass}>
          {INTERACTION_KINDS.filter((k) => k.manual).map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </select>
        <Input name="occurred_on" type="date" aria-label="Fecha" defaultValue={today} max={today} />
        <select name="product_id" aria-label="Producto (opcional)" defaultValue="" className={selectClass}>
          <option value="">Sin producto</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <Textarea
        name="body"
        rows={3}
        required
        maxLength={4000}
        placeholder="Qué pasó: qué preguntó, qué le ofreciste, cómo quedaron…"
        aria-label="Detalle"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Volver a escribirle
          <select name="follow_days" defaultValue="0" className={`${selectClass} h-9 w-auto`}>
            <option value="0">—</option>
            <option value="1">mañana</option>
            <option value="3">en 3 días</option>
            <option value="7">en 1 semana</option>
            <option value="30">en 1 mes</option>
          </select>
        </label>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Guardar en el historial
        </Button>
      </div>
    </form>
  );
}

export function DeleteInteractionButton({ id, customerId }: { id: string; customerId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);
  const remove = async () => {
    if (!window.confirm("¿Borrar esta entrada del historial?")) return;
    setBusy(true);
    const result = await deleteInteractionAction(id, customerId);
    setBusy(false);
    if (!result.ok) toast.error(result.error);
    else router.refresh();
  };
  return (
    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={remove} disabled={busy} aria-label="Borrar del historial">
      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
    </Button>
  );
}

// ------------------------------------------------------------
// Avisos "Avisame cuando llegue"
// ------------------------------------------------------------

export function WishDialog({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    const result = await saveWishAction(customerId, {
      brand: fd.get("brand"),
      model: fd.get("model"),
      max_price_usd: fd.get("max_price_usd"),
      notes: fd.get("notes"),
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Aviso guardado. Cuando entre algo así, aparece en la ficha del producto.");
    setOpen(false);
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <BellRing className="h-4 w-4" aria-hidden="true" /> Nuevo aviso
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Avisarle cuando llegue</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="wish-brand">Marca *</Label>
            <Input id="wish-brand" name="brand" required maxLength={100} placeholder="Rolex" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wish-model">Modelo o referencia</Label>
            <Input id="wish-model" name="model" maxLength={150} placeholder="Submariner" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wish-price">Presupuesto máximo (US$)</Label>
            <Input id="wish-price" name="max_price_usd" type="number" min="1" step="1" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="wish-notes">Detalle</Label>
            <Input id="wish-notes" name="notes" maxLength={500} placeholder="Esfera negra, con papeles" />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Guardar aviso
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function WishStatusButtons({
  wishId,
  status,
  productId,
}: {
  wishId: string;
  status: "activo" | "avisado" | "cerrado";
  /** Si viene, "Ya le avisé" registra este producto como el que se le ofreció. */
  productId?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  const set = async (next: "activo" | "avisado" | "cerrado") => {
    setBusy(true);
    const result = await setWishStatusAction(wishId, { status: next, product_id: productId ?? null });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success(next === "avisado" ? "Anotado en su historial." : next === "cerrado" ? "Aviso cerrado." : "Aviso reactivado.");
    router.refresh();
  };

  if (status !== "activo") {
    return (
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void set("activo")}>
        Reactivar
      </Button>
    );
  }
  return (
    <div className="flex flex-wrap gap-1">
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void set("avisado")}>
        <Check className="h-4 w-4" aria-hidden="true" /> Ya le avisé
      </Button>
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => void set("cerrado")}>
        Cerrar
      </Button>
    </div>
  );
}
