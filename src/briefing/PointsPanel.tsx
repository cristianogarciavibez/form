import { Check, Minus, Plus, RotateCcw, Scale } from "lucide-react";
import type { Option } from "./schema";
import { distributeEqually, pointsStatus, pointsTotal, zeroPoints } from "./logic";
import { cn } from "@/lib/utils";

interface Props {
  id: string;
  options: Option[];
  value: Record<string, number> | undefined;
  onChange: (v: Record<string, number>) => void;
  confirmed: boolean;
  onConfirm?: (() => void) | undefined;
  onSkip?: (() => void) | undefined;
  example?: boolean;
}

export function PointsPanel({ id, options, value, onChange, confirmed, onConfirm, onSkip, example }: Props) {
  const pts = value ?? {};
  const total = pointsTotal(pts);
  const st = pointsStatus(total);
  const keys = options.map((o) => o.value);
  const upd = (k: string, n: number) => onChange({ ...zeroPoints(keys), ...pts, [k]: Math.max(0, Math.min(100, Math.round(n || 0))) });

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-[2rem] border bg-card p-5 shadow-card sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-md">
          {example && <span className="mb-2 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-widest text-accent-foreground">Exemplo · não salva nada</span>}
          <h2 id={`${id}-title`} className="font-display text-2xl font-extrabold leading-tight sm:text-3xl">O que importa mais para o seu projeto?</h2>
          <p className="mt-1 text-muted-foreground">Distribua 100 pontos entre os pilares.</p>
        </div>
        <div className="text-right" aria-live="polite">
          <p className={cn("font-display text-5xl font-extrabold tabular-nums sm:text-6xl", st.kind === "ok" ? "text-success" : st.kind === "retire" ? "text-destructive" : "")}>
            {total}<span className="text-2xl text-muted-foreground">/100</span>
          </p>
          <p className={cn("text-sm font-bold", st.kind === "ok" ? "text-success" : st.kind === "retire" ? "text-destructive" : "text-muted-foreground")}>{st.text}</p>
        </div>
      </header>

      <div className="mt-8 space-y-7">
        {options.map((o) => {
          const n = pts[o.value] ?? 0;
          const sid = `${id}-${o.value}`;
          return (
            <div key={o.value} style={{ "--c": o.color ?? "var(--primary)", "--fill": `${n}%` } as React.CSSProperties}>
              <div className="mb-2 flex items-end justify-between gap-3">
                <div>
                  <label htmlFor={sid} className="flex items-center gap-2 text-lg font-bold">
                    <span aria-hidden className="size-3 rounded-full" style={{ background: "var(--c)" }} />{o.label}
                  </label>
                  {o.help && <p id={`${sid}-help`} className="text-sm text-muted-foreground">{o.help}</p>}
                </div>
                <span className="font-display text-2xl font-extrabold tabular-nums">{n}%</span>
              </div>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => upd(o.value, n - 5)} disabled={n === 0} aria-label={`Tirar 5 pontos de ${o.label}`} className="grid size-9 shrink-0 place-items-center rounded-full border hover:bg-muted disabled:opacity-30"><Minus className="size-4" aria-hidden /></button>
                <input id={sid} type="range" min={0} max={100} step={1} value={n} aria-describedby={o.help ? `${sid}-help` : undefined}
                  aria-valuetext={`${n} pontos`} onChange={(e) => upd(o.value, Number(e.target.value))} className="pillar-range" />
                <button type="button" onClick={() => upd(o.value, n + 5)} disabled={n === 100} aria-label={`Adicionar 5 pontos a ${o.label}`} className="grid size-9 shrink-0 place-items-center rounded-full border hover:bg-muted disabled:opacity-30"><Plus className="size-4" aria-hidden /></button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-8 border-t pt-6">
        <div className="flex h-4 overflow-hidden rounded-full bg-muted" aria-hidden>
          {options.map((o) => {
            const n = pts[o.value] ?? 0;
            return n > 0 ? <div key={o.value} className="h-full transition-all" style={{ width: `${(n / Math.max(100, total)) * 100}%`, background: o.color ?? "var(--primary)" }} /> : null;
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onChange(zeroPoints(keys))} className="choice py-2 text-sm"><RotateCcw className="size-4" aria-hidden /> Reiniciar</button>
          <button type="button" onClick={() => onChange(distributeEqually(keys))} className="choice py-2 text-sm"><Scale className="size-4" aria-hidden /> Distribuir igualmente</button>
          <div className="ml-auto flex flex-wrap items-center gap-3">
            {onSkip && total === 0 && <button type="button" onClick={onSkip} className="text-sm font-bold underline underline-offset-4">Pular e definir depois</button>}
            {confirmed && <span className="flex items-center gap-1 text-sm font-bold text-success"><Check className="size-4" aria-hidden /> Confirmado</span>}
            {onConfirm && (
              <button type="button" onClick={onConfirm} disabled={total !== 100}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 font-bold text-primary-foreground shadow-pop disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none">
                {example ? "Confirmar prioridades (exemplo)" : "Confirmar prioridades"}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
