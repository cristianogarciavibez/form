import { Check, X, Building, Store, UsersRound, HelpCircle } from "lucide-react";
import { PointsPanel } from "./PointsPanel";
import { UNKNOWN, RECOMMEND, MATRIX_VALUES, DEFAULT_BRAND_COLOR, matrixRows, type Answers, type Question, type Money } from "./schema";
import { toggleMulti, visibleOptions, budgetToSlider, sliderToBudget, budgetTier, BUDGET_MIN, BUDGET_MAX, BUDGET_STEPS } from "./logic";
import { cn } from "@/lib/utils";

interface Props {
  q: Question;
  a: Answers;
  set: (id: string, v: unknown) => void;
  error?: string | undefined;
  pointsConfirmed?: boolean | undefined;
  onConfirmPoints?: (() => void) | undefined;
  onSkipPoints?: (() => void) | undefined;
}

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function UnknownChips({ q, a, set }: Props) {
  const v = a[q.id];
  return (
    <div className="mt-2 flex flex-wrap gap-2">
      {[{ v: UNKNOWN, l: "Não sei" }, { v: RECOMMEND, l: "Quero recomendação" }].map((c) => (
        <button key={c.v} type="button" aria-pressed={v === c.v}
          onClick={() => set(q.id, v === c.v ? undefined : c.v)}
          className="choice px-3 py-1.5 text-sm">{c.l}</button>
      ))}
    </div>
  );
}

export function Field(props: Props) {
  const { q, a, set, error } = props;
  const id = `q-${q.id}`;
  const errId = `${id}-err`;
  const helpId = `${id}-help`;
  const v = a[q.id];
  const isUnk = v === UNKNOWN || v === RECOMMEND;
  const describedBy = [q.help ? helpId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined;

  if (q.type === "notice") {
    return <p className="rounded-lg bg-warning px-4 py-3 text-sm text-warning-foreground">{q.label}</p>;
  }

  const label = (
    <span className="mb-2 block text-lg font-bold leading-snug">
      {q.prompt && <span className="mb-1 block font-display text-2xl font-extrabold leading-tight sm:text-3xl">{q.prompt}</span>}
      {q.label}{q.required && <span className="text-primary" aria-hidden> *</span>}
      {q.max && <span className="ml-2 text-sm font-medium text-muted-foreground">({((v as string[]) ?? []).length} de {q.max})</span>}
    </span>
  );
  const foot = (
    <>
      {q.help && <p id={helpId} className="mt-1.5 text-sm text-muted-foreground">{q.help}</p>}
      {error && <p id={errId} role="alert" className="mt-1.5 text-sm font-semibold text-destructive">{error}</p>}
    </>
  );

  if (["text", "email", "tel", "url", "date", "textarea"].includes(q.type)) {
    const common = {
      id, "aria-invalid": !!error, "aria-describedby": describedBy, required: q.required,
      placeholder: q.placeholder, className: "field",
      value: isUnk ? "" : ((v as string) ?? ""),
      onChange: (e: { target: { value: string } }) => set(q.id, e.target.value),
    };
    return (
      <div>
        <label htmlFor={id}>{label}</label>
        {q.type === "textarea" ? <textarea rows={4} {...common} /> :
          <input type={q.type} autoComplete={q.type === "email" ? "email" : q.type === "tel" ? "tel" : undefined} {...common} />}
        {q.unknown && <UnknownChips {...props} />}
        {foot}
      </div>
    );
  }

  if (q.type === "color") {
    const chosen = typeof v === "string" && v ? v : undefined;
    return (
      <div>
        <label htmlFor={id}>{label}</label>
        <div className="flex items-center gap-4 rounded-2xl border bg-card p-4">
          <input id={id} type="color" value={chosen ?? DEFAULT_BRAND_COLOR} aria-describedby={describedBy}
            onChange={(e) => set(q.id, e.target.value)}
            className="h-14 w-20 cursor-pointer rounded-xl border-2 border-border bg-transparent p-1" />
          <div className="text-sm">
            <p className="font-bold">{chosen ? `Sua escolha: ${chosen}` : `Padrão exibido: ${DEFAULT_BRAND_COLOR} (rosa Vibez)`}</p>
            <p className="text-muted-foreground">{chosen ? "Toque para ajustar." : "Toque na cor para escolher a sua — nada é assumido por você."}</p>
          </div>
          {chosen && (
            <button type="button" onClick={() => set(q.id, undefined)} className="ml-auto text-sm font-bold underline underline-offset-4 hover:text-primary">Limpar</button>
          )}
        </div>
        {foot}
      </div>
    );
  }

  if (q.type === "single" || q.type === "multi") {
    const opts = visibleOptions(q, a);
    const multi = q.type === "multi";
    const sel = multi ? ((v as string[]) ?? []) : [];
    const atMax = multi && q.max ? sel.length >= q.max : false;
    return (
      <fieldset aria-describedby={describedBy}>
        <legend>{label}</legend>
        {multi && q.max && (
          <div className="mb-4 grid grid-cols-3 gap-2" aria-label={`Escolhidos: ${sel.length} de ${q.max}`}>
            {Array.from({ length: q.max }, (_, i) => {
              const x = sel[i];
              const opt = x ? q.options?.find((op) => op.value === x) : undefined;
              const Icon = opt?.icon;
              return x ? (
                <div key={i} className="relative flex min-h-24 animate-pop flex-col justify-between rounded-2xl bg-foreground p-3 text-background">
                  <span className="text-xs font-bold text-primary">#{i + 1}</span>
                  {Icon && <Icon className="size-5 text-primary" aria-hidden />}
                  <span className="text-sm font-bold leading-tight">{opt?.label ?? x}</span>
                  <button type="button" onClick={() => set(q.id, sel.filter((y) => y !== x))} aria-label={`Remover ${opt?.label ?? x}`} className="absolute right-2 top-2 rounded-full p-1 hover:bg-background/20"><X className="size-4" aria-hidden /></button>
                </div>
              ) : (
                <div key={i} className="grid min-h-24 place-items-center rounded-2xl border-2 border-dashed text-sm font-semibold text-muted-foreground">Espaço {i + 1}</div>
              );
            })}
          </div>
        )}
        <div role={multi ? "group" : "radiogroup"} aria-label={q.label} className="grid gap-2.5 sm:grid-cols-2">
          {opts.map((o) => {
            const checked = multi ? sel.includes(o.value) : v === o.value;
            const Icon = o.icon;
            return (
              <button key={o.value} type="button"
                role={multi ? "checkbox" : "radio"} aria-checked={checked}
                disabled={multi && !checked && atMax && !o.exclusive}
                onClick={() => set(q.id, multi ? toggleMulti(q, sel, o.value) : checked ? undefined : o.value)}
                className="choice">
                {Icon && <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", checked ? "bg-primary text-primary-foreground" : "bg-muted")}><Icon className="size-5" aria-hidden /></span>}
                <span className="flex-1">{o.label}</span>
                {checked && <Check className="size-5 text-primary" aria-hidden />}
              </button>
            );
          })}
        </div>
        {foot}
      </fieldset>
    );
  }

  if (q.type === "points") {
    return (
      <fieldset aria-describedby={describedBy}>
        <legend className="sr-only">{q.label}</legend>
        <PointsPanel id={id} options={q.options ?? []} value={v as Record<string, number> | undefined} onChange={(x) => set(q.id, x)}
          confirmed={!!props.pointsConfirmed} onConfirm={props.onConfirmPoints} onSkip={props.onSkipPoints} />
        {foot}
      </fieldset>
    );
  }

  if (q.type === "money") {
    const m = (v as Money) ?? {};
    const modes = [{ v: "valor", l: "Tenho um valor" }, { v: "nao_definido", l: "Não definido" }, { v: "conversar", l: "Prefiro conversar com a agência" }] as const;
    return (
      <fieldset>
        <legend>{label}</legend>
        <div role="radiogroup" aria-label={q.label} className="grid gap-2.5 sm:grid-cols-3">
          {modes.map((x) => (
            <button key={x.v} type="button" role="radio" aria-checked={m.mode === x.v} className="choice" onClick={() => set(q.id, { mode: x.v, value: x.v === "valor" ? m.value : undefined })}>{x.l}</button>
          ))}
        </div>
        {m.mode === "valor" && (() => {
          const num = Number(m.value) || 0;
          const pos = budgetToSlider(num);
          const tier = budgetTier(num);
          return (
            <div className="mt-4 rounded-[1.5rem] border bg-card p-5 shadow-card" style={{ "--c": "var(--primary)", "--fill": `${num ? (pos / BUDGET_STEPS) * 100 : 0}%` } as React.CSSProperties}>
              <label htmlFor={id} className="mb-1 block text-sm font-semibold">Valor exato em reais (R$) — é ele que vale</label>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold text-muted-foreground">R$</span>
                <input id={id} type="number" inputMode="numeric" min={0} step="1000" className="field font-display text-2xl" value={m.value ?? ""} onChange={(e) => set(q.id, { mode: "valor", value: e.target.value })} placeholder="Digite o valor" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">{num > 0 ? brl(num) : "Nenhum valor informado ainda."}</p>
              <label htmlFor={`${id}-slider`} className="mt-5 block text-sm font-semibold">Ou arraste para uma estimativa</label>
              <input id={`${id}-slider`} type="range" min={0} max={BUDGET_STEPS} step={1} value={pos} className="pillar-range mt-3"
                aria-valuetext={num > 0 ? brl(num) : "sem valor"} onChange={(e) => set(q.id, { mode: "valor", value: String(sliderToBudget(Number(e.target.value))) })} />
              <div className="mt-2 flex justify-between text-xs font-semibold text-muted-foreground"><span>{brl(BUDGET_MIN)}</span><span>{brl(150_000)}</span><span>{brl(1_000_000)}</span><span>{brl(BUDGET_MAX)}+</span></div>
              {num > BUDGET_MAX && <p className="mt-2 text-sm font-semibold">Acima da escala do controle — mantemos exatamente {brl(num)}.</p>}
              {tier && <p className="mt-4 font-display text-xl font-extrabold text-primary">“{tier}”</p>}
              {tier && <p className="text-xs text-muted-foreground">Metáfora da faixa, não uma avaliação de viabilidade.</p>}
            </div>
          );
        })()}
        {foot}
      </fieldset>
    );
  }

  if (q.type === "matrix") {
    const rows = matrixRows(a);
    const val = (v as Record<string, string>) ?? {};
    return (
      <fieldset>
        <legend>{label}</legend>
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.value} role="radiogroup" aria-label={r.label} className="rounded-xl border bg-card p-3">
              <p className="mb-2 font-bold">{r.label}</p>
              <div className="flex flex-wrap gap-2">
                {MATRIX_VALUES.map((m) => {
                  const checked = val[r.value] === m.value;
                  const MI = { agencia: Building, marca: Store, terceiro: UsersRound, definir: HelpCircle }[m.value] ?? HelpCircle;
                  return (
                    <button key={m.value} type="button" role="radio" aria-checked={checked} className="choice gap-1.5 rounded-full px-3 py-1.5 text-sm"
                      onClick={() => { const n = { ...val }; if (checked) delete n[r.value]; else n[r.value] = m.value; set(q.id, n); }}><MI className="size-4" aria-hidden /> {m.label}</button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        {foot}
      </fieldset>
    );
  }
  return null;
}
