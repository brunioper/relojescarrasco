"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { saveReviewsAction } from "@/app/admin/resenas/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  REVIEW_SOURCES,
  REVIEW_SOURCE_LABELS,
  formatReviewMonth,
  reviewSchema,
  sortReviews,
  type Review,
  type ReviewsData,
} from "@/lib/reviews";

const thisMonth = () => new Date().toISOString().slice(0, 7);

const blank = (): Review => ({
  id: crypto.randomUUID(),
  name: "",
  location: "",
  text: "",
  rating: 5,
  source: "google",
  watch: "",
  month: thisMonth(),
});

const SELECT =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ReviewsManager({ initial }: { initial: ReviewsData }) {
  const router = useRouter();
  const [items, setItems] = React.useState<Review[]>(initial.items);
  const [googleUrl, setGoogleUrl] = React.useState(initial.googleUrl);
  const [draft, setDraft] = React.useState<Review | null>(null);
  const [busy, setBusy] = React.useState(false);

  const persist = async (next: Review[], url = googleUrl) => {
    setBusy(true);
    const result = await saveReviewsAction({ items: next, googleUrl: url });
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    setItems(sortReviews(next));
    toast.success("Guardado. Ya se ve en el sitio.");
    router.refresh();
    return true;
  };

  const saveDraft = async () => {
    if (!draft) return;
    const parsed = reviewSchema.safeParse(draft);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisá la reseña.");
      return;
    }
    const exists = items.some((r) => r.id === parsed.data.id);
    const next = exists ? items.map((r) => (r.id === parsed.data.id ? parsed.data : r)) : [...items, parsed.data];
    if (await persist(next)) setDraft(null);
  };

  const remove = async (review: Review) => {
    if (!window.confirm(`¿Borrar la reseña de ${review.name}? Deja de verse en el sitio.`)) return;
    await persist(items.filter((r) => r.id !== review.id));
  };

  const set = <K extends keyof Review>(key: K, value: Review[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <CardTitle className="text-base">
            {items.length === 0 ? "Todavía no hay reseñas" : `${items.length} ${items.length === 1 ? "reseña" : "reseñas"}`}
          </CardTitle>
          {!draft && (
            <Button onClick={() => setDraft(blank())} disabled={busy}>
              <Plus className="h-4 w-4" /> Agregar reseña
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {draft && (
            <div className="space-y-4 rounded-md border bg-muted/40 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="r-name">Nombre</Label>
                  <Input id="r-name" value={draft.name} maxLength={60} placeholder="Martín G." onChange={(e) => set("name", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-location">Barrio o ciudad (opcional)</Label>
                  <Input id="r-location" value={draft.location} maxLength={60} placeholder="Carrasco" onChange={(e) => set("location", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="r-watch">Reloj que compró o vendió (opcional)</Label>
                  <Input id="r-watch" value={draft.watch} maxLength={80} placeholder="Omega Seamaster" onChange={(e) => set("watch", e.target.value)} />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="r-rating">Estrellas</Label>
                    <select id="r-rating" className={SELECT} value={draft.rating} onChange={(e) => set("rating", Number(e.target.value))}>
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="r-source">Dónde</Label>
                    <select id="r-source" className={SELECT} value={draft.source} onChange={(e) => set("source", e.target.value as Review["source"])}>
                      {REVIEW_SOURCES.map((s) => (
                        <option key={s} value={s}>{REVIEW_SOURCE_LABELS[s]}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="r-month">Mes</Label>
                    <Input id="r-month" type="month" value={draft.month} onChange={(e) => set("month", e.target.value)} />
                  </div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-text">Reseña (tal cual la escribió el cliente)</Label>
                <Textarea id="r-text" rows={4} maxLength={600} value={draft.text} onChange={(e) => set("text", e.target.value)} />
                <p className="text-xs text-muted-foreground">{draft.text.length}/600</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={saveDraft} disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />} Guardar
                </Button>
                <Button variant="ghost" onClick={() => setDraft(null)} disabled={busy}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {items.length === 0 && !draft && (
            <p className="text-sm text-muted-foreground">
              Empezá por 3 a 6 reseñas recientes. Con 3 o más, el sitio muestra también el promedio.
            </p>
          )}

          <ul className="divide-y">
            {items.map((review) => (
              <li key={review.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-sm font-medium">
                    {review.name}
                    <span className="ml-2 inline-flex items-center gap-0.5 text-amber-600" aria-label={`${review.rating} estrellas`}>
                      {Array.from({ length: review.rating }, (_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                      ))}
                    </span>
                  </p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{review.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {REVIEW_SOURCE_LABELS[review.source]} · {formatReviewMonth(review.month)}
                    {review.watch && ` · ${review.watch}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" aria-label={`Editar reseña de ${review.name}`} onClick={() => setDraft(review)} disabled={busy}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Borrar reseña de ${review.name}`} onClick={() => remove(review)} disabled={busy}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Link a tus reseñas de Google (opcional)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Si tenés ficha de Google, pegá el link: el sitio muestra «Ver todas en Google». Es lo que
            más confianza da, porque esas reseñas no las podés editar vos.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input value={googleUrl} maxLength={300} placeholder="https://g.page/r/..." onChange={(e) => setGoogleUrl(e.target.value)} />
            <Button variant="outline" onClick={() => persist(items, googleUrl.trim())} disabled={busy}>
              Guardar link
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
