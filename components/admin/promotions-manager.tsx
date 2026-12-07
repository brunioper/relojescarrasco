"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  deletePromotionAction,
  savePromotionAction,
  setPromotionActiveAction,
} from "@/app/admin/promociones/actions";
import { formatUsd } from "@/lib/formatting/currency";
import { promoPriceUsd } from "@/lib/promo";
import { cn } from "@/lib/utils";

export type AdminPromotion = {
  id: string;
  name: string;
  headline: string | null;
  percent_off: number;
  starts_at: string;
  ends_at: string;
  applies_to_all_watches: boolean;
  is_active: boolean;
  product_ids: string[];
};

export type PickerProduct = {
  id: string;
  name: string;
  brand: string;
  price_usd: number | null;
  category: string;
  imageUrl: string | null;
};

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO → valor de <input type="datetime-local"> en la hora de este navegador. */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("es-UY", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function statusOf(p: AdminPromotion, now: number): { label: string; tone: string } {
  if (!p.is_active) return { label: "Pausada", tone: "bg-muted text-muted-foreground" };
  if (Date.parse(p.ends_at) <= now) return { label: "Terminada", tone: "bg-muted text-muted-foreground" };
  if (Date.parse(p.starts_at) > now) return { label: "Programada", tone: "bg-amber-100 text-amber-900" };
  return { label: "En curso", tone: "bg-emerald-100 text-emerald-900" };
}

/** Atajos de fechas: hoy → fecha especial a las 23:59. */
function preset(kind: "navidad" | "anio") {
  const now = new Date();
  const year = now.getFullYear();
  const end = kind === "navidad" ? new Date(year, 11, 24, 23, 59) : new Date(year, 11, 31, 23, 59);
  const start = new Date(now.getTime() + 5 * 60_000);
  return {
    name: kind === "navidad" ? "Navidad" : "Fin de año",
    starts: toLocalInput(start.toISOString()),
    ends: toLocalInput((end > start ? end : new Date(end.setFullYear(year + 1))).toISOString()),
  };
}

export function PromotionsManager({
  promotions,
  products,
  isAdmin,
}: {
  promotions: AdminPromotion[];
  products: PickerProduct[];
  isAdmin: boolean;
}) {
  const [editing, setEditing] = React.useState<AdminPromotion | "new" | null>(null);
  const [now] = React.useState(() => Date.now());

  return (
    <div className="space-y-4">
      {isAdmin && !editing && (
        <Button onClick={() => setEditing("new")}>
          <Plus className="h-4 w-4" /> Nueva promoción
        </Button>
      )}

      {editing && (
        <PromotionForm
          initial={editing === "new" ? null : editing}
          products={products}
          onClose={() => setEditing(null)}
        />
      )}

      {promotions.length === 0 && !editing && (
        <div className="rounded-xl border bg-card py-12 text-center text-sm text-muted-foreground">
          Todavía no hay promociones.
        </div>
      )}

      <ul className="space-y-3">
        {promotions.map((p) => {
          const status = statusOf(p, now);
          return (
            <li key={p.id} className="rounded-xl border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-foreground px-2 py-0.5 font-mono text-xs text-gold">−{p.percent_off}%</span>
                <span className="text-base font-medium">{p.name}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", status.tone)}>{status.label}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {fmt(p.starts_at)} → {fmt(p.ends_at)} ·{" "}
                {p.applies_to_all_watches ? "Todos los relojes" : `${p.product_ids.length} relojes`}
              </p>
              {p.headline && <p className="mt-1 text-sm">“{p.headline}”</p>}
              {isAdmin && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                    Editar
                  </Button>
                  <ToggleButton promotion={p} />
                  <DeleteButton promotion={p} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ToggleButton({ promotion }: { promotion: AdminPromotion }) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        const r = await setPromotionActiveAction(promotion.id, !promotion.is_active);
        setPending(false);
        if (!r.ok) return toast.error(r.error);
        toast.success(promotion.is_active ? "Promoción pausada." : "Promoción reactivada.");
        router.refresh();
      }}
    >
      {promotion.is_active ? "Pausar" : "Reactivar"}
    </Button>
  );
}

function DeleteButton({ promotion }: { promotion: AdminPromotion }) {
  const router = useRouter();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="ghost" className="text-destructive">
          Eliminar
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Eliminar “{promotion.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Se borra la promoción y deja de verse en el sitio. Las consultas que ya llegaron conservan el precio
            que vio el cliente. No se puede deshacer; si solo querés frenarla, usá “Pausar”.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              const r = await deletePromotionAction(promotion.id);
              if (!r.ok) return toast.error(r.error);
              toast.success("Promoción eliminada.");
              router.refresh();
            }}
          >
            Eliminar
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function PromotionForm({
  initial,
  products,
  onClose,
}: {
  initial: AdminPromotion | null;
  products: PickerProduct[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [name, setName] = React.useState(initial?.name ?? "");
  const [headline, setHeadline] = React.useState(initial?.headline ?? "");
  const [percent, setPercent] = React.useState(String(initial?.percent_off ?? 10));
  const [starts, setStarts] = React.useState(initial ? toLocalInput(initial.starts_at) : "");
  const [ends, setEnds] = React.useState(initial ? toLocalInput(initial.ends_at) : "");
  const [all, setAll] = React.useState(initial?.applies_to_all_watches ?? false);
  const [active, setActive] = React.useState(initial?.is_active ?? true);
  const [selected, setSelected] = React.useState<Set<string>>(new Set(initial?.product_ids ?? []));
  const [search, setSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const pct = Math.min(70, Math.max(0, Number(percent) || 0));
  const visible = products.filter((p) =>
    `${p.brand} ${p.name}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const applyPreset = (kind: "navidad" | "anio") => {
    const p = preset(kind);
    if (!name) setName(p.name);
    setStarts(p.starts);
    setEnds(p.ends);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!starts || !ends) return toast.error("Completá las fechas de inicio y fin.");
    setSaving(true);
    const r = await savePromotionAction({
      id: initial?.id ?? null,
      name,
      headline,
      percent_off: percent,
      starts_at: new Date(starts).toISOString(),
      ends_at: new Date(ends).toISOString(),
      applies_to_all_watches: all,
      product_ids: all ? [] : [...selected],
      is_active: active,
    });
    setSaving(false);
    if (!r.ok) return toast.error(r.error);
    toast.success("Promoción guardada. Ya se ve en el sitio en las fechas elegidas.");
    onClose();
    router.refresh();
  };

  return (
    <form onSubmit={save} className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-xl">{initial ? "Editar promoción" : "Nueva promoción"}</h2>
        {!initial && (
          <div className="flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("navidad")}>
              Navidad
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => applyPreset("anio")}>
              Fin de año
            </Button>
          </div>
        )}
      </div>

      {/* Así se ve arriba del sitio. */}
      <div className="overflow-hidden rounded-md">
        <p className="bg-foreground px-4 py-2 text-center font-mono text-[0.7rem] uppercase tracking-[0.16em] text-background">
          <span className="text-gold">{name || "Nombre"}</span> · {headline || `${pct}% off ${all ? "en todos los relojes" : "en relojes seleccionados"}`} ·{" "}
          <span className="text-background/60">Termina en</span> 2d 04:12:09
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="promo-name">Nombre</Label>
          <Input id="promo-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Navidad" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-pct">Descuento (%)</Label>
          <div className="flex gap-2">
            <Input id="promo-pct" type="number" inputMode="numeric" min={1} max={70} value={percent} onChange={(e) => setPercent(e.target.value)} className="w-24" required />
            {[5, 10, 15, 20].map((n) => (
              <Button key={n} type="button" size="sm" variant={pct === n ? "default" : "outline"} onClick={() => setPercent(String(n))}>
                {n}%
              </Button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="promo-headline">
            Texto del aviso <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Input
            id="promo-headline"
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            maxLength={120}
            placeholder={`${pct}% off en relojes seleccionados`}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-start">Empieza</Label>
          <Input id="promo-start" type="datetime-local" value={starts} onChange={(e) => setStarts(e.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="promo-end">Termina</Label>
          <Input id="promo-end" type="datetime-local" value={ends} onChange={(e) => setEnds(e.target.value)} required />
          <p className="text-xs text-muted-foreground">Al llegar esta hora, la promoción desaparece sola del sitio.</p>
        </div>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">¿A qué relojes aplica?</legend>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={all ? "default" : "outline"} onClick={() => setAll(true)}>
            Todos los relojes
          </Button>
          <Button type="button" size="sm" variant={!all ? "default" : "outline"} onClick={() => setAll(false)}>
            Elegir relojes {!all && selected.size > 0 ? `(${selected.size})` : ""}
          </Button>
        </div>

        {!all && (
          <div className="rounded-md border">
            <div className="border-b p-2">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar marca o modelo" className="h-9" />
            </div>
            <ul className="max-h-80 divide-y overflow-y-auto">
              {visible.map((p) => {
                const checked = selected.has(p.id);
                return (
                  <li key={p.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-accent">
                      <input type="checkbox" checked={checked} onChange={() => toggle(p.id)} className="h-4 w-4 accent-[var(--primary)]" />
                      {p.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.imageUrl} alt="" className="h-10 w-8 shrink-0 rounded-sm bg-muted object-cover" />
                      ) : (
                        <span className="h-10 w-8 shrink-0 rounded-sm bg-muted" />
                      )}
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block truncate font-medium">{p.name}</span>
                        <span className="text-xs text-muted-foreground">{p.brand}</span>
                      </span>
                      {p.price_usd !== null && (
                        <span className="shrink-0 text-right text-xs tabular">
                          <span className="block text-muted-foreground line-through">{formatUsd(p.price_usd)}</span>
                          <span className="font-medium">{formatUsd(promoPriceUsd(p.price_usd, pct))}</span>
                        </span>
                      )}
                    </label>
                  </li>
                );
              })}
              {visible.length === 0 && <li className="p-4 text-center text-sm text-muted-foreground">Sin resultados.</li>}
            </ul>
          </div>
        )}
      </fieldset>

      <label className="flex items-center gap-3 text-sm">
        <Switch checked={active} onCheckedChange={setActive} />
        Activa (si la apagás, no se muestra aunque esté en fecha)
      </label>

      <div className="flex gap-2">
        <Button type="submit" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Guardar promoción
        </Button>
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        El precio “antes” que ve el cliente es el precio de lista del reloj. Cada consulta guarda el precio con
        descuento que vio, para que sepas cuál respetar.
      </p>
    </form>
  );
}

