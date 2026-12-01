import {
  QUESTIONS, SCREENS, STEPS, UNKNOWN, RECOMMEND, MATRIX_VALUES, SCHEMA_VERSION, matrixRows,
  type Answers, type Question, type Option, type Money,
} from "./schema";

export function visibleOptions(q: Question, a: Answers): Option[] {
  return (q.options ?? []).filter((o) => !o.when || o.when(a));
}

export function isVisible(q: Question, a: Answers) {
  return !q.when || q.when(a);
}

export function visibleQuestions(a: Answers, screenId?: string) {
  return QUESTIONS.filter((q) => q.type !== "notice" && (!screenId || q.screen === screenId) && isVisible(q, a));
}

export function visibleScreens(a: Answers) {
  return SCREENS.filter((s) => QUESTIONS.some((q) => q.screen === s.id && isVisible(q, a)));
}

/** Valor sanitizado: remove opções ocultas por condição e linhas de matriz não selecionadas. */
export function cleanValue(q: Question, a: Answers): unknown {
  const v = a[q.id];
  if (q.type === "multi" && Array.isArray(v)) {
    const ok = new Set(visibleOptions(q, a).map((o) => o.value));
    const r = (v as string[]).filter((x) => ok.has(x));
    return r.length ? r : undefined;
  }
  if (q.type === "matrix" && v && typeof v === "object") {
    const rows = matrixRows(a).map((r) => r.value);
    const out: Record<string, string> = {};
    for (const r of rows) if ((v as Record<string, string>)[r]) out[r] = (v as Record<string, string>)[r]!;
    return Object.keys(out).length ? out : undefined;
  }
  if (q.type === "single" && typeof v === "string") {
    return visibleOptions(q, a).some((o) => o.value === v) ? v : undefined;
  }
  return v;
}

export function isAnswered(q: Question, a: Answers): boolean {
  const v = cleanValue(q, a);
  if (v === undefined || v === null) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (q.type === "points") return pointsTotal(v as Record<string, number>) === 100;
  if (q.type === "money") {
    const m = v as Money;
    return m.mode === "nao_definido" || m.mode === "conversar" || (m.mode === "valor" && !!m.value && Number(m.value) > 0);
  }
  if (q.type === "matrix") return Object.keys(v as object).length > 0;
  return true;
}

export function pointsTotal(v: Record<string, number> | undefined) {
  if (!v) return 0;
  return Object.values(v).reduce((s, n) => s + (Number(n) || 0), 0);
}

export function progress(a: Answers, step?: number) {
  const qs = visibleQuestions(a).filter((q) => step === undefined || SCREENS.find((s) => s.id === q.screen)!.step === step);
  const done = qs.filter((q) => isAnswered(q, a)).length;
  return { done, total: qs.length, pct: qs.length ? Math.round((done / qs.length) * 100) : 0 };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Erros bloqueantes apenas para formato inválido / obrigatórios mínimos. "Não sei" nunca bloqueia. */
export function screenErrors(screenId: string, a: Answers): Record<string, string> {
  const errs: Record<string, string> = {};
  for (const q of visibleQuestions(a, screenId)) {
    const v = a[q.id];
    if (q.required && !isAnswered(q, a)) errs[q.id] = "Campo necessário para continuarmos.";
    if (q.type === "email" && typeof v === "string" && v.trim() && !EMAIL_RE.test(v.trim())) errs[q.id] = "Confira o formato do e-mail.";
    if (q.type === "points" && v && pointsTotal(v as Record<string, number>) > 0 && pointsTotal(v as Record<string, number>) !== 100) {
      errs[q.id] = `A soma precisa ser exatamente 100 (agora: ${pointsTotal(v as Record<string, number>)}).`;
    }
  }
  if (screenId === "s1-contato") {
    const e = String(a["email"] ?? "").trim();
    const t = String(a["telefone"] ?? "").trim();
    if (!e && !t) errs["email"] = errs["email"] ?? "Informe e-mail ou telefone.";
  }
  return errs;
}

// ----- seleção (regras de limite e exclusividade) -----
export function toggleMulti(q: Question, current: string[] | undefined, value: string): string[] {
  const cur = current ?? [];
  const opt = q.options?.find((o) => o.value === value);
  if (cur.includes(value)) return cur.filter((x) => x !== value);
  if (opt?.exclusive) return [value];
  const exclusives = new Set((q.options ?? []).filter((o) => o.exclusive).map((o) => o.value));
  const next = cur.filter((x) => !exclusives.has(x));
  if (q.max && next.length >= q.max) return next;
  return [...next, value];
}

export function distributeEqually(keys: string[]): Record<string, number> {
  const base = Math.floor(100 / keys.length);
  let rest = 100 - base * keys.length;
  const out: Record<string, number> = {};
  for (const k of keys) { out[k] = base + (rest > 0 ? 1 : 0); rest--; }
  return out;
}

// ----- formatação / resumo -----
export function formatValue(q: Question, a: Answers): string {
  const v = cleanValue(q, a);
  if (!isAnswered(q, a)) {
    if (q.type === "points" && v) return `Incompleto (soma ${pointsTotal(v as Record<string, number>)}/100)`;
    return "A definir";
  }
  if (v === UNKNOWN) return "Não sei";
  if (v === RECOMMEND) return "Quero recomendação";
  const lbl = (x: string) => (x === RECOMMEND ? "Quero recomendação" : q.options?.find((o) => o.value === x)?.label ?? x);
  switch (q.type) {
    case "single": return lbl(v as string);
    case "multi": return (v as string[]).map(lbl).join(", ");
    case "points": return Object.entries(v as Record<string, number>).map(([k, n]) => `${lbl(k)} ${n}`).join(" · ");
    case "money": {
      const m = v as Money;
      if (m.mode === "nao_definido") return "Não definido";
      if (m.mode === "conversar") return "Prefiro conversar com a agência";
      return Number(m.value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    }
    case "matrix": {
      const rows = matrixRows(a);
      return Object.entries(v as Record<string, string>).map(([k, r]) => `${rows.find((x) => x.value === k)?.label ?? k}: ${MATRIX_VALUES.find((m) => m.value === r)?.label}`).join(" · ");
    }
    case "date": return new Date(`${v}T12:00:00`).toLocaleDateString("pt-BR");
    default: return String(v);
  }
}

// ----- alertas determinísticos (não impeditivos) -----
const DATE_ORDER = ["data_proposta", "data_aprovacao", "data_producao", "data_montagem", "data_evento", "data_desmontagem"];
const isDate = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

export function alerts(a: Answers, today = new Date()): string[] {
  const out: string[] = [];
  const qs = new Map(visibleQuestions(a).map((q) => [q.id, q]));
  const dates = DATE_ORDER.filter((id) => qs.has(id) && isDate(a[id])).map((id) => ({ id, d: a[id] as string, label: qs.get(id)!.label }));
  for (let i = 0; i < dates.length; i++) for (let j = i + 1; j < dates.length; j++) {
    if (dates[j]!.d < dates[i]!.d) out.push(`Datas incoerentes: “${dates[j]!.label}” está antes de “${dates[i]!.label}”.`);
  }
  const t = today.toISOString().slice(0, 10);
  for (const d of dates) if (d.d < t) out.push(`“${d.label}” está no passado.`);

  const escopo = (cleanValue(QUESTIONS.find((q) => q.id === "escopo")!, a) as string[] | undefined) ?? [];
  const excl = qs.has("exclusoes_detalhe") ? String(a["exclusoes_detalhe"] ?? "").toLowerCase() : "";
  if (excl) {
    for (const r of matrixRows(a)) {
      const key = r.label.split(/[ /]/)[0]!.toLowerCase();
      if (key.length > 3 && excl.includes(key)) out.push(`“${r.label}” está no escopo e também aparece nas exclusões do budget.`);
    }
  }
  if (a["resp_modelo"] === "integral" && qs.has("matriz")) {
    const m = (cleanValue(qs.get("matriz")!, a) as Record<string, string> | undefined) ?? {};
    const others = Object.entries(m).filter(([, v]) => v === "marca" || v === "terceiro");
    if (others.length) out.push("Responsabilidade marcada como integral, mas há entregáveis atribuídos à marca ou a terceiros.");
  }
  if (escopo.length === 0 && a["resp_modelo"]) out.push("Nenhum entregável foi selecionado no escopo.");
  return out;
}

// ----- payload: apenas ramos visíveis -----
export function buildPayload(a: Answers) {
  const steps = STEPS.map((s) => ({
    etapa: s.n,
    titulo: s.title,
    respostas: visibleQuestions(a)
      .filter((q) => SCREENS.find((x) => x.id === q.screen)!.step === s.n)
      .map((q) => ({ id: q.id, pergunta: q.label, valor: isAnswered(q, a) ? cleanValue(q, a) : null, exibicao: formatValue(q, a) })),
  }));
  const pendencias = steps.flatMap((s) => s.respostas.filter((r) => r.valor === null).map((r) => r.id));
  return { schema: "briefing-inteligente", versao: SCHEMA_VERSION, geradoEm: new Date().toISOString(), etapas: steps, pendencias, alertas: alerts(a) };
}

// ----- prioridades: confirmação explícita -----
/** Impressão digital da distribuição; a confirmação só vale enquanto a distribuição não muda. */
export function pointsFingerprint(v: unknown): string {
  if (!v || typeof v !== "object") return "";
  return Object.entries(v as Record<string, number>).filter(([, n]) => Number(n) > 0).sort(([a], [b]) => a.localeCompare(b)).map(([k, n]) => `${k}:${n}`).join("|");
}
export function isPointsConfirmed(confirmed: Record<string, string> | undefined, id: string, v: unknown) {
  const fp = pointsFingerprint(v);
  return !!fp && pointsTotal(v as Record<string, number>) === 100 && confirmed?.[id] === fp;
}
export function zeroPoints(keys: string[]): Record<string, number> {
  return Object.fromEntries(keys.map((k) => [k, 0]));
}
export function pointsStatus(total: number): { kind: "faltam" | "retire" | "ok"; n: number; text: string } {
  if (total === 100) return { kind: "ok", n: 0, text: "Tudo certo!" };
  if (total < 100) return { kind: "faltam", n: 100 - total, text: `Faltam ${100 - total} pontos` };
  return { kind: "retire", n: total - 100, text: `Retire ${total - 100} pontos` };
}

// ----- orçamento: slider lúdico em escala logarítmica; o valor digitado é a fonte de verdade -----
export const BUDGET_MIN = 10_000;
export const BUDGET_MAX = 5_000_000;
export const BUDGET_STEPS = 1000;
export function budgetToSlider(value: number): number {
  if (!value || value <= BUDGET_MIN) return 0;
  if (value >= BUDGET_MAX) return BUDGET_STEPS;
  return Math.round((Math.log(value / BUDGET_MIN) / Math.log(BUDGET_MAX / BUDGET_MIN)) * BUDGET_STEPS);
}
export function sliderToBudget(pos: number): number {
  const raw = BUDGET_MIN * Math.pow(BUDGET_MAX / BUDGET_MIN, Math.max(0, Math.min(BUDGET_STEPS, pos)) / BUDGET_STEPS);
  const unit = raw < 100_000 ? 1_000 : raw < 1_000_000 ? 10_000 : 50_000;
  return Math.round(raw / unit) * unit;
}
/** Metáfora da faixa — não é avaliação de viabilidade nem promessa de custo. */
export function budgetTierKey(value: number): "guerrilha" | "tech" | "escala" | null {
  if (!value || value <= 0) return null;
  if (value < 150_000) return "guerrilha";
  if (value < 1_000_000) return "tech";
  return "escala";
}
export function budgetTier(value: number): string | null {
  const k = budgetTierKey(value);
  if (k === "guerrilha") return "Verba de guerrilha";
  if (k === "tech") return "Estrutura com tecnologia";
  if (k === "escala") return "Produção de grande escala";
  return null;
}

// ----- palco: cada fase acende um elemento conforme respostas aplicáveis (não por visita) -----
export function stageLevels(a: Answers): number[] {
  return STEPS.map((s) => progress(a, s.n)).map((p) => (p.total ? p.done / p.total : 0));
}
