"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ExternalLink, KeyRound, Loader2, Sparkles } from "lucide-react";
import {
  connectAiAction,
  disconnectAiAction,
  setAiBudgetAction,
  setAiModelAction,
  testAiAction,
} from "@/app/admin/configuracion/ai-actions";
import { AI_MODEL_OPTIONS, apiKeyFormatError, maskedKey, normalizeApiKey, type AiStatus } from "@/lib/ai/connection";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/formatting/date";

const usd = (value: number) => `US$ ${value.toLocaleString("es-UY", { maximumFractionDigits: 2 })}`;

const STEPS: { text: string; href?: string; link?: string }[] = [
  {
    text: "Creá la cuenta de la API de Anthropic (es aparte de la suscripción de Claude).",
    href: "https://console.anthropic.com",
    link: "Abrir console.anthropic.com",
  },
  {
    text: "En Billing cargá US$ 5 de crédito (alcanza para meses) y, en Limits, poné un límite mensual de US$ 5.",
    href: "https://console.anthropic.com/settings/billing",
    link: "Abrir Billing",
  },
  {
    text: "En API Keys tocá «Create Key», ponele de nombre relojes-carrasco, copiala y pegala acá abajo.",
    href: "https://console.anthropic.com/settings/keys",
    link: "Abrir API Keys",
  },
];

/**
 * Conectar la IA en un solo lugar: pegar la clave (se prueba antes de
 * guardarla), elegir el modelo y fijar el tope de gasto del mes.
 */
export function AiConnectionCard({
  status,
  usage,
  budget,
}: {
  status: AiStatus;
  usage: { usd: number; calls: number };
  budget: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<null | "conectar" | "probar" | "modelo" | "desconectar" | "tope">(null);
  const [key, setKey] = React.useState("");
  const [changingKey, setChangingKey] = React.useState(false);
  const [model, setModel] = React.useState(status.model);
  const [budgetInput, setBudgetInput] = React.useState(String(budget));

  React.useEffect(() => setModel(status.model), [status.model]);

  const showKeyForm = !status.connected || changingKey;
  const keyProblem = key ? apiKeyFormatError(normalizeApiKey(key)) : null;
  const usedRatio = budget > 0 ? Math.min(1, usage.usd / budget) : 1;

  const connect = async () => {
    setBusy("conectar");
    const result = await connectAiAction({ key, model });
    setBusy(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("IA conectada. Ya podés completar fichas desde las fotos.");
    setKey("");
    setChangingKey(false);
    router.refresh();
  };

  const test = async () => {
    setBusy("probar");
    const result = await testAiAction();
    setBusy(null);
    if (result.ok) toast.success("La conexión funciona.");
    else toast.error(result.error);
  };

  const changeModel = async (next: string) => {
    const previous = model;
    setModel(next);
    if (!status.connected) return; // Se guarda junto con la clave al conectar.
    setBusy("modelo");
    const result = await setAiModelAction({ model: next });
    setBusy(null);
    if (!result.ok) {
      setModel(previous);
      toast.error(result.error);
      return;
    }
    toast.success("Modelo cambiado.");
    router.refresh();
  };

  const disconnect = async () => {
    if (!window.confirm("¿Desconectar la IA? La carga a mano sigue funcionando igual.")) return;
    setBusy("desconectar");
    const result = await disconnectAiAction();
    setBusy(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("IA desconectada.");
    router.refresh();
  };

  const saveBudget = async () => {
    setBusy("tope");
    const result = await setAiBudgetAction({ budget: budgetInput });
    setBusy(null);
    if (!result.ok) toast.error(result.error);
    else {
      toast.success("Tope guardado.");
      router.refresh();
    }
  };

  return (
    <section id="ia" className="scroll-mt-20 space-y-5 rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="ia-titulo">
      <div className="flex items-start gap-3">
        <span className="rounded-md bg-primary/10 p-2 text-primary">
          <Sparkles className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id="ia-titulo" className="text-base font-semibold">
            Inteligencia artificial
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Completa fichas desde las fotos, convierte historias de Instagram en productos y escribe
            guiones de reels. Nunca publica ni guarda nada sin tu revisión, salvo lo que actives en
            Instagram.
          </p>
        </div>
      </div>

      {/* Estado */}
      {status.connected ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4">
          <div className="space-y-1 text-sm">
            <p className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Conectada
            </p>
            <p className="text-muted-foreground">
              Clave {maskedKey(status.last4 ?? "")}
              {status.source === "panel" && status.connectedAt
                ? `, cargada el ${formatDateTime(status.connectedAt)}.`
                : ", cargada en Vercel (ANTHROPIC_API_KEY)."}
            </p>
            {status.source === "vercel" && (
              <p className="text-xs text-muted-foreground">
                Si pegás una clave acá, se usa la del panel y la de Vercel queda de respaldo.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={test} disabled={busy !== null}>
              {busy === "probar" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Probar conexión
            </Button>
            {!changingKey && (
              <Button variant="outline" onClick={() => setChangingKey(true)} disabled={busy !== null}>
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {status.source === "panel" ? "Cambiar clave" : "Usar otra clave"}
              </Button>
            )}
            {status.source === "panel" && (
              <Button variant="ghost" onClick={disconnect} disabled={busy !== null}>
                {busy === "desconectar" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Desconectar
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {status.unreadable
            ? "La clave guardada ya no se puede leer (cambió la clave del servidor). Pegala de nuevo para reconectar."
            : "Todavía no está conectada. Son 3 pasos y unos 5 minutos; mientras tanto, todo se carga a mano como siempre."}
        </p>
      )}

      {/* Pasos + clave */}
      {showKeyForm && (
        <div className="space-y-4">
          {!status.connected && (
            <ol className="space-y-2 text-sm">
              {STEPS.map((step, i) => (
                <li key={step.text} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                    {i + 1}
                  </span>
                  <span>
                    {step.text}{" "}
                    {step.href && (
                      <a
                        href={step.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {step.link}
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <div className="space-y-2">
            <Label htmlFor="ai-key">Clave de la API</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="ai-key"
                type="password"
                autoComplete="off"
                spellCheck={false}
                value={key}
                onChange={(e) => setKey(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && key && !keyProblem && busy === null) void connect();
                }}
                placeholder="sk-ant-…"
                aria-invalid={keyProblem ? true : undefined}
                aria-describedby="ai-key-help"
              />
              <Button onClick={connect} disabled={busy !== null || !key || keyProblem !== null}>
                {busy === "conectar" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Probar y conectar
              </Button>
              {changingKey && (
                <Button variant="ghost" onClick={() => { setChangingKey(false); setKey(""); }} disabled={busy !== null}>
                  Cancelar
                </Button>
              )}
            </div>
            <p id="ai-key-help" className={keyProblem ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {keyProblem ??
                "Antes de guardarla se hace una prueba mínima (cuesta una fracción de centavo). Se guarda cifrada y nunca se vuelve a mostrar completa."}
            </p>
          </div>
        </div>
      )}

      {/* Modelo */}
      <fieldset className="space-y-2" disabled={busy !== null}>
        <legend className="text-sm font-medium">Modelo</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {AI_MODEL_OPTIONS.map((option) => (
            <label
              key={option.id}
              className="flex cursor-pointer gap-3 rounded-lg border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
            >
              <input
                type="radio"
                name="ai-model"
                value={option.id}
                checked={model === option.id}
                onChange={() => void changeModel(option.id)}
                className="mt-1"
              />
              <span>
                <span className="block font-medium">{option.label}</span>
                <span className="text-xs text-muted-foreground">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
        {busy === "modelo" && (
          <p className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Probando el modelo nuevo…
          </p>
        )}
      </fieldset>

      {/* Gasto */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ai-budget">Tope de gasto por mes (US$)</Label>
            <div className="flex gap-2">
              <Input
                id="ai-budget"
                type="number"
                min="0"
                max="500"
                step="1"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-28"
              />
              <Button
                variant="outline"
                onClick={saveBudget}
                disabled={busy !== null || budgetInput === String(budget) || budgetInput === ""}
              >
                {busy === "tope" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Guardar
              </Button>
            </div>
          </div>
          <p className="text-sm text-muted-foreground">
            Este mes: <span className="font-medium text-foreground">{usd(usage.usd)}</span> de {usd(budget)} ·{" "}
            {usage.calls} {usage.calls === 1 ? "consulta" : "consultas"}
          </p>
        </div>
        <div
          className="h-2 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label="Gasto de IA del mes"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(usedRatio * 100)}
        >
          <div
            className={usedRatio >= 0.9 ? "h-full bg-amber-500" : "h-full bg-primary"}
            style={{ width: `${usedRatio * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Al llegar al tope, la IA se pausa hasta el mes siguiente (lo de Instagram queda guardado
          esperando) y la carga a mano sigue funcionando.
        </p>
      </div>
    </section>
  );
}
