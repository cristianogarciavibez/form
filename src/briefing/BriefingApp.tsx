import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CloudOff, CloudUpload, Download, Loader2, LogOut, Paperclip, Pencil, Printer, AlertTriangle, PartyPopper, Menu, Trash2, X, Ticket, Link2 } from "lucide-react";
import { QUESTIONS, SCREENS, STEPS, type Answers, type Money } from "./schema";
import { visibleScreens, visibleQuestions, progress, screenErrors, formatValue, alerts, buildPayload, isAnswered, stageLevels, isPointsConfirmed, pointsFingerprint, budgetTierKey } from "./logic";
import { Stage } from "./Stage";
import { BrandDots, BrandLogo, BrandSlogan } from "./Brand";
import { PointsPanel } from "./PointsPanel";
import { loadDraft, saveDraft, clearDraft, serverConfigured, type Draft } from "./storage";
import { useRemoteSync } from "./remote/useRemoteSync";
import type { AttachmentItem } from "./remote/attachments";
import { Field } from "./Fields";
import { cn } from "@/lib/utils";

type View = "welcome" | "form" | "review" | "ticket" | "done";

const TYPE_LABEL: Record<string, string> = Object.fromEntries((QUESTIONS.find((q) => q.id === "tipo")!.options ?? []).map((o) => [o.value, o.label]));

function LocalBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning px-3 py-1 text-xs font-bold text-warning-foreground">
      <CloudOff className="size-3.5" aria-hidden /> Modo local · servidor não conectado
    </span>
  );
}

function HeaderBadge({ user }: { user: { email: string } | null }) {
  if (!serverConfigured) return <LocalBadge />;
  if (user) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
        Conectado como {user.email}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-warning px-3 py-1 text-xs font-bold text-warning-foreground">
      <CloudOff className="size-3.5" aria-hidden /> Modo local · entre para salvar na nuvem
    </span>
  );
}

export function BriefingApp() {
  const [hydrated, setHydrated] = useState(false);
  const [view, setView] = useState<View>("welcome");
  const [answers, setAnswers] = useState<Answers>({});
  const [screenId, setScreenId] = useState(SCREENS[0]!.id);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [existing, setExisting] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [celebrate, setCelebrate] = useState<number | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [confirmed, setConfirmed] = useState<Record<string, string>>({});
  const [demo, setDemo] = useState<Record<string, number>>({});
  const [finishError, setFinishError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const applyRemote = useCallback((a: Answers, c: Record<string, string>, screen: string, submitted?: { protocol: string; at: string }) => {
    setAnswers(a);
    setConfirmed(c);
    if (submitted) setView("done");
    else if (screen === "review") setView("review");
    else { setScreenId(screen); setView("form"); }
  }, []);

  const remote = useRemoteSync({ answers, screenId, view, confirmed, hydrated }, applyRemote);
  const canSubmit = serverConfigured && !!remote.user;

  const finish = async () => {
    setFinishError(null);
    if (canSubmit) {
      const res = await remote.submit();
      if (!res.ok) { setFinishError(res.error ?? "Falha no envio. Suas respostas continuam salvas."); return; }
      // só após a confirmação do servidor: limpa o rascunho local DESTE briefing
      clearDraft();
    }
    setView("done");
  };

  useEffect(() => { setExisting(loadDraft()); setHydrated(true); }, []);

  // autosave local
  useEffect(() => {
    if (!hydrated || view === "welcome") return;
    const t = setTimeout(() => {
      const d: Draft = { answers, screen: view === "review" ? "review" : screenId, updatedAt: new Date().toISOString(), status: view === "done" ? "completed_local" : "draft", meta: { confirmed } };
      if (saveDraft(d)) setSavedAt(d.updatedAt);
    }, 350);
    return () => clearTimeout(t);
  }, [answers, screenId, view, hydrated, confirmed]);

  const screens = useMemo(() => visibleScreens(answers), [answers]);
  const idx = Math.max(0, screens.findIndex((s) => s.id === screenId));
  const screen = (screens[idx] ?? screens[0])!;
  const total = progress(answers);

  useEffect(() => { headingRef.current?.focus(); window.scrollTo({ top: 0 }); }, [screenId, view]);
  useEffect(() => { if (celebrate) { const t = setTimeout(() => setCelebrate(null), 2600); return () => clearTimeout(t); } return undefined; }, [celebrate]);

  const set = (id: string, v: unknown) => {
    setAnswers((p) => ({ ...p, [id]: v }));
    setErrors((e) => { if (!e[id]) return e; const n = { ...e }; delete n[id]; return n; });
  };

  const start = (resume: boolean) => {
    if (resume && existing) {
      setAnswers(existing.answers);
      setConfirmed(existing.meta?.confirmed ?? {});
      if (existing.screen === "review" || existing.status === "completed_local") setView("review");
      else { setScreenId(existing.screen); setView("form"); }
    } else {
      clearDraft(); setAnswers({}); setConfirmed({}); setScreenId(SCREENS[0]!.id); setView("form");
    }
  };

  const next = (force = false) => {
    if (!force) {
      const pq = visibleQuestions(answers, screen.id).find((q) => q.type === "points");
      if (pq && answers[pq.id] && !isPointsConfirmed(confirmed, pq.id, answers[pq.id]) && Object.values(answers[pq.id] as Record<string, number>).some((n) => n > 0)) {
        setErrors({ [pq.id]: "Feche 100 pontos e toque em “Confirmar prioridades”." });
        return;
      }
    }
    const errs = screenErrors(screen.id, answers);
    setErrors(errs);
    if (Object.keys(errs).length) {
      document.getElementById(`q-${Object.keys(errs)[0]}`)?.focus();
      return;
    }
    const nxt = screens[idx + 1];
    if (!nxt || nxt.step !== screen.step) setCelebrate(screen.step);
    if (nxt) setScreenId(nxt.id); else setView("review");
  };
  const back = () => { setErrors({}); if (idx > 0) setScreenId(screens[idx - 1]!.id); else setView("welcome"); };
  const goto = (id: string) => { setScreenId(id); setView("form"); setNavOpen(false); };

  if (!hydrated) return <div className="min-h-screen" />;

  if (view === "welcome") {
    const demoOpts = QUESTIONS.find((q) => q.id === "pesos_ativacao")!.options ?? [];
    return (
      <main className="relative min-h-screen overflow-hidden px-6 py-8 sm:px-12">
        <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-primary/15 blur-3xl" />
        <header className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-3"><BrandLogo /><BrandDots /></span>
          <HeaderBadge user={remote.user} />
        </header>
        <section className="relative mx-auto grid w-full max-w-6xl items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="mb-5 text-sm font-bold uppercase tracking-[0.2em] text-primary">🎪 Operação: O Briefing Inesquecível</p>
            <h1 ref={headingRef} tabIndex={-1} className="font-display text-5xl font-extrabold leading-[0.95] sm:text-7xl">
              Grandes ideias começam com uma <em className="font-serif italic text-primary">boa conversa.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">Seis fases. A cada resposta, o palco ganha estrutura, som, luzes, refletores e público. Sem cronômetro e sem resposta errada — “Não sei” também vale.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => start(false)} className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground shadow-pop transition hover:-translate-y-0.5">
                {existing ? "Começar um novo" : "Montar meu palco"} <ArrowRight className="size-5" aria-hidden />
              </button>
              {existing && (
                <button onClick={() => start(true)} className="rounded-full border-2 border-foreground px-7 py-4 text-lg font-bold transition hover:bg-foreground hover:text-background">
                  Continuar rascunho
                </button>
              )}
            </div>
            {existing && <p className="mt-4 text-sm text-muted-foreground">Rascunho salvo neste dispositivo em {new Date(existing.updatedAt).toLocaleString("pt-BR")}. “Começar um novo” descarta o anterior.</p>}
            {serverConfigured && !remote.user && <AuthPanel remote={remote} />}
            {remote.user && (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {remote.remote?.status === "draft" && (
                  <button onClick={() => applyRemote(remote.remote!.answers, remote.remote!.meta?.confirmed ?? {}, remote.remote!.screen)} className="rounded-full border-2 border-foreground px-7 py-4 text-lg font-bold transition hover:bg-foreground hover:text-background">
                    Continuar rascunho da nuvem
                  </button>
                )}
                {remote.protocol && (
                  <button onClick={() => setView("done")} className="rounded-full border-2 border-primary px-7 py-4 text-lg font-bold text-primary">
                    Ver briefing enviado · {remote.protocol}
                  </button>
                )}
                {existing && !remote.remote && (
                  <button onClick={async () => { const err = await remote.importLocalDraft(); if (err) setFinishError(err); }} className="inline-flex items-center gap-2 rounded-full border-2 border-foreground px-6 py-3 font-bold transition hover:bg-foreground hover:text-background">
                    <CloudUpload className="size-5" aria-hidden /> Importar rascunho deste dispositivo
                  </button>
                )}
                <button onClick={() => void remote.signOut()} className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground underline underline-offset-4 hover:text-primary">
                  <LogOut className="size-4" aria-hidden /> Sair da conta
                </button>
                {finishError && <p role="alert" className="w-full text-sm font-semibold text-destructive">{finishError}</p>}
              </div>
            )}
          </div>
          <figure>
            <Stage levels={[1, 1, 0.6, 0.4, 0.3, 0]} label="Exemplo de palco parcialmente montado" />
            <figcaption className="mt-2 text-xs text-muted-foreground">Exemplo ilustrativo. O seu palco começa vazio.</figcaption>
          </figure>
        </section>
        <section className="relative mx-auto max-w-4xl pb-10">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-muted-foreground">Experimente uma das mecânicas</p>
          <PointsPanel id="demo" example options={demoOpts} value={demo} onChange={setDemo} confirmed={false}
            onConfirm={() => { setDemo({}); }} />
          <p className="mt-2 text-xs text-muted-foreground">Exemplo isolado: nada aqui entra no seu briefing. Confirmar apenas limpa o exemplo.</p>
        </section>
        <footer className="relative flex flex-wrap items-center justify-between gap-4 pb-4">
          <p className="text-xs text-muted-foreground">Suas respostas ficam apenas neste navegador até a conexão com o servidor ser concluída.</p>
          <BrandSlogan />
        </footer>
      </main>
    );
  }

  const inv = answers["investimento"] as Money | undefined;
  const tier = budgetTierKey(Number(inv?.value) || 0);
  const summary = [
    ["Marca", answers["marca"] as string],
    ["Projeto", answers["projeto"] as string],
    ["Tipo", TYPE_LABEL[answers["tipo"] as string]],
    ["Público", formatValue(QUESTIONS.find((q) => q.id === "publico")!, answers).replace("A definir", "")],
    ["Estreia", answers["data_projeto"] ? formatValue(QUESTIONS.find((q) => q.id === "data_projeto")!, answers) : undefined],
    ["Investimento", inv ? formatValue(QUESTIONS.find((q) => q.id === "investimento")!, answers) : undefined],
  ];

  const sidebar = (
    <nav aria-label="Etapas do briefing" className="flex h-full flex-col gap-8">
      <div>
        <span className="flex items-center gap-3"><BrandLogo /><BrandDots /></span>
        <Stage levels={stageLevels(answers)} tier={tier} className="mt-4" />
        <div className="mt-5">
          <div className="mb-1.5 flex justify-between text-sm font-semibold"><span>Progresso</span><span>{total.pct}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={total.pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso do briefing">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${total.pct}%` }} />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">{total.done} de {total.total} perguntas aplicáveis</p>
        </div>
      </div>
      <ol className="space-y-1">
        {STEPS.map((s) => {
          const p = progress(answers, s.n);
          const first = screens.find((x) => x.step === s.n);
          const active = view === "form" && screen.step === s.n;
          return (
            <li key={s.n}>
              <button type="button" onClick={() => first && goto(first.id)} aria-current={active ? "step" : undefined}
                className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition", active ? "bg-foreground text-background" : "hover:bg-muted")}>
                <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-sm font-extrabold", p.pct === 100 ? "bg-primary text-primary-foreground" : active ? "bg-background text-foreground" : "bg-muted")}>
                  {p.pct === 100 ? <Check className="size-4" aria-hidden /> : s.n}
                </span>
                <span className="flex-1 text-sm font-semibold leading-tight"><span className="block text-[10px] uppercase tracking-widest opacity-60">Fase {s.n}</span>{s.phase}</span>
                <span className="text-xs opacity-70">{p.done}/{p.total}</span>
              </button>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={() => { setView("review"); setNavOpen(false); }} aria-current={view === "review" ? "step" : undefined}
            className={cn("flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold", view === "review" ? "bg-foreground text-background" : "hover:bg-muted")}>
            <span className="grid size-8 place-items-center rounded-full bg-accent text-accent-foreground"><Pencil className="size-4" aria-hidden /></span> Revisão
          </button>
        </li>
      </ol>
      <div className="rounded-2xl border bg-card p-4 shadow-card">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Resumo do projeto</p>
        <dl className="space-y-1.5 text-sm">
          {summary.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2"><dt className="text-muted-foreground">{k}</dt><dd className="truncate text-right font-semibold">{v || "—"}</dd></div>
          ))}
        </dl>
      </div>
      <p className="mt-auto text-xs text-muted-foreground" aria-live="polite">
        {remote.user
          ? remote.saveState === "saving" ? "Salvando na nuvem…"
            : remote.saveState === "saved" ? "Salvo na nuvem"
            : remote.saveState === "error" ? "Erro ao salvar — tentando de novo"
            : remote.saveState === "conflict" ? "Conflito de versão — escolha qual manter"
            : savedAt ? `Salvo neste dispositivo · ${new Date(savedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Ainda não salvo"
          : savedAt ? `Salvo neste dispositivo · ${new Date(savedAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Ainda não salvo"}
      </p>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[300px_1fr]">
      <aside className="no-print sticky top-0 hidden h-screen overflow-y-auto border-r bg-card/60 p-6 lg:block">{sidebar}</aside>

      {/* mobile topo */}
      <div className="no-print sticky top-0 z-20 border-b bg-background/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <button onClick={() => setNavOpen(true)} className="flex items-center gap-2 font-semibold" aria-expanded={navOpen} aria-controls="mobile-nav">
            <Menu className="size-5" aria-hidden /> {view === "form" ? `Fase ${screen.step} de 6` : "Revisão"}
          </button>
          <span className="text-xs text-muted-foreground">{savedAt ? "Salvo neste dispositivo" : ""}</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${total.pct}%` }} /></div>
      </div>
      {navOpen && (
        <div id="mobile-nav" role="dialog" aria-modal="true" aria-label="Etapas" className="no-print fixed inset-0 z-30 overflow-y-auto bg-background p-6 lg:hidden">
          <button onClick={() => setNavOpen(false)} className="absolute right-4 top-4 rounded-full p-2 hover:bg-muted" aria-label="Fechar"><X className="size-6" /></button>
          {sidebar}
        </div>
      )}

      <main className="mx-auto w-full max-w-3xl px-5 pb-32 pt-8 sm:px-10 sm:pt-14">
        {celebrate && (
          <div role="status" className="no-print relative mb-6 flex animate-pop items-center gap-3 rounded-2xl bg-foreground px-5 py-4 text-background">
            <PartyPopper className="size-6 text-primary" aria-hidden />
            <span className="font-bold">Fase {celebrate} fechada! {(() => { const p = progress(answers, celebrate); return p.done === p.total ? `${STEPS[celebrate - 1]!.element[0]!.toUpperCase()}${STEPS[celebrate - 1]!.element.slice(1)} no ponto.` : `${p.done} de ${p.total} respostas acenderam ${STEPS[celebrate - 1]!.element}.`; })()}</span>
            {[0, 1, 2, 3, 4].map((i) => <span key={i} aria-hidden className="absolute size-2 animate-confetti rounded-full" style={{ left: `${15 + i * 17}%`, top: 8, animationDelay: `${i * 80}ms`, background: ["var(--vibez-pink)", "var(--vibez-purple-bright)", "var(--vibez-blue-bright)"][i % 3] }} />)}
          </div>
        )}

        {remote.saveState === "conflict" && (
          <div role="alert" className="no-print mb-6 rounded-2xl border border-warning-foreground/30 bg-warning p-5 text-warning-foreground">
            <p className="font-bold">Este briefing foi alterado em outro dispositivo{remote.conflictAt ? ` (${new Date(remote.conflictAt).toLocaleString("pt-BR")})` : ""}.</p>
            <p className="mt-1 text-sm">Escolha qual versão manter. Nada foi sobrescrito automaticamente.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => void remote.resolveConflict("remote")} className="rounded-full bg-foreground px-5 py-2 text-sm font-bold text-background">Usar a versão da nuvem</button>
              <button onClick={() => void remote.resolveConflict("local")} className="rounded-full border-2 border-foreground px-5 py-2 text-sm font-bold">Manter a deste dispositivo</button>
            </div>
          </div>
        )}

        {view === "form" && (
          <form onSubmit={(e) => { e.preventDefault(); next(); }} noValidate>
            <div className="mb-6 lg:hidden"><Stage levels={stageLevels(answers)} tier={tier} /></div>
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Fase {screen.step} · {STEPS[screen.step - 1]!.phase}</p>
            <h1 ref={headingRef} tabIndex={-1} className="mt-3 font-display text-4xl font-extrabold leading-tight sm:text-5xl">{screen.title}</h1>
            {screen.intro && <p className="mt-3 text-lg text-muted-foreground">{screen.intro}</p>}
            <div className="mt-10 space-y-9">
              {QUESTIONS.filter((q) => q.screen === screen.id && (!q.when || q.when(answers))).map((q) => (
                <Field key={q.id} q={q} a={answers} set={set} error={errors[q.id]}
                  pointsConfirmed={q.type === "points" ? isPointsConfirmed(confirmed, q.id, answers[q.id]) : undefined}
                  onConfirmPoints={q.type === "points" ? () => { setConfirmed((c) => ({ ...c, [q.id]: pointsFingerprint(answers[q.id]) })); next(true); } : undefined}
                  onSkipPoints={q.type === "points" ? () => next(true) : undefined} />
              ))}
            </div>
            <div className="no-print fixed inset-x-0 bottom-0 z-10 border-t bg-background/95 px-5 py-4 backdrop-blur lg:left-[300px]">
              <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
                <button type="button" onClick={back} className="inline-flex items-center gap-2 rounded-full px-5 py-3 font-bold hover:bg-muted"><ArrowLeft className="size-5" aria-hidden /> Voltar</button>
                {visibleQuestions(answers, screen.id).some((q) => q.type === "points") ? (
                  <span className="text-sm text-muted-foreground">Confirme as prioridades no painel</span>
                ) : (
                  <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground shadow-pop">
                    {screens[idx + 1] ? "Continuar" : "Revisar briefing"} <ArrowRight className="size-5" aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </form>
        )}

        {view === "review" && (
          <Review answers={answers} headingRef={headingRef} goto={goto} onTicket={() => setView("ticket")}
            canSubmit={canSubmit}
            attachmentsNode={remote.user && remote.remote ? <AttachmentsPanel remote={remote} /> : null} />
        )}

        {view === "ticket" && (
          <TicketView answers={answers} headingRef={headingRef} tier={tier}
            onEdit={() => setView("review")} onFinish={finish}
            canSubmit={canSubmit} submitting={remote.submitting} finishError={finishError}
            uploadsInFlight={remote.uploadsInFlight} attachments={remote.attachments} />
        )}

        {view === "done" && (
          <section className="py-10">
            <div className="mb-6 grid size-16 animate-pop place-items-center rounded-full bg-primary text-primary-foreground"><Check className="size-8" aria-hidden /></div>
            <h1 ref={headingRef} tabIndex={-1} className="font-display text-5xl font-extrabold leading-tight">
              {remote.protocol ? "Pronto. Agora é com a gente!" : "Rascunho concluído neste dispositivo"}
            </h1>
            {remote.protocol && (
              <p className="mt-4 rounded-xl bg-primary/10 px-4 py-3 font-semibold text-primary">
                Briefing enviado à agência. Protocolo <strong>{remote.protocol}</strong>{remote.submittedAt ? ` · ${new Date(remote.submittedAt).toLocaleString("pt-BR")}` : ""}
              </p>
            )}
            {!remote.protocol && (
              <p className="mt-4 rounded-xl bg-warning px-4 py-3 font-semibold text-warning-foreground">
                Este briefing <strong>não foi enviado</strong> à agência: {serverConfigured ? "você não estava conectado à sua conta no momento da conclusão" : "o servidor ainda não está conectado"}. Exporte o JSON ou imprima para compartilhar.
              </p>
            )}
            <p className="mt-6 text-muted-foreground">O briefing orienta a proposta. Escopo, investimento, prazos e responsabilidades serão formalizados em documentos comerciais.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ExportButtons answers={answers} attachments={remote.attachments} />
              <button onClick={() => setView("review")} className="choice">Voltar à revisão</button>
              {remote.protocol && (
                <button onClick={async () => { const err = await remote.reopen(); if (!err) setView("review"); }} className="choice">Reabrir briefing para revisão</button>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

function AuthPanel({ remote }: { remote: ReturnType<typeof useRemoteSync> }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [stage, setStage] = useState<"email" | "code">("email");
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="mt-8 max-w-md rounded-2xl border bg-card p-5 shadow-card">
      <p className="font-bold">Entre para salvar na nuvem e enviar à agência</p>
      <p className="mt-1 text-sm text-muted-foreground">Sem senha: enviamos um código de 6 dígitos para o seu e-mail. Suas respostas ficam visíveis só para você.</p>
      {stage === "email" ? (
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); setErr(null); const r = await remote.sendCode(email); if (r) setErr("Não foi possível enviar o código. Confira o e-mail."); else setStage("code"); }}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" aria-label="E-mail" className="min-w-0 flex-1 rounded-full border bg-background px-4 py-3" />
          <button disabled={remote.authBusy} className="rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-60">{remote.authBusy ? "Enviando…" : "Enviar código"}</button>
        </form>
      ) : (
        <form className="mt-4 flex flex-wrap gap-2" onSubmit={async (e) => { e.preventDefault(); setErr(null); const r = await remote.verifyCode(email, code); if (r) setErr("Código inválido ou expirado. Tente de novo."); }}>
          <input inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código de 6 dígitos" aria-label="Código de verificação" className="min-w-0 flex-1 rounded-full border bg-background px-4 py-3" />
          <button disabled={remote.authBusy} className="rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground disabled:opacity-60">Entrar</button>
        </form>
      )}
      {err && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{err}</p>}
    </div>
  );
}

function AttachmentsPanel({ remote }: { remote: ReturnType<typeof useRemoteSync> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const readOnly = remote.remote?.status === "submitted";
  const send = async (f: File | undefined) => { if (f) await remote.upload(f); };
  return (
    <section className="no-print mt-8 rounded-2xl border bg-card p-5 shadow-card" aria-label="Anexos">
      <p className="mb-1 flex items-center gap-2 font-bold"><Paperclip className="size-5" aria-hidden /> Anexos</p>
      <p className="text-sm text-muted-foreground">PDF, PNG, JPG ou WebP · até 10 MB cada.</p>
      <p className="mt-2 flex items-start gap-2 rounded-xl bg-warning px-3 py-2 text-sm font-semibold text-warning-foreground">
        <Link2 className="mt-0.5 size-4 shrink-0" aria-hidden /> Qualquer pessoa com o link poderá acessar este arquivo.
      </p>
      <ul className="mt-4 space-y-2">
        {remote.attachments.map((f) => (
          <li key={f.path} className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-2.5 text-sm">
            <button type="button" onClick={() => void remote.openAttachment(f)} className="truncate font-semibold underline underline-offset-4 hover:text-primary">{f.name}</button>
            {!readOnly && (
              <button type="button" onClick={() => void remote.removeAtt(f)} aria-label={`Remover ${f.name}`} className="shrink-0 rounded-full p-1.5 hover:bg-background"><Trash2 className="size-4" aria-hidden /></button>
            )}
          </li>
        ))}
        {remote.attachments.length === 0 && <li className="text-sm text-muted-foreground">Nenhum anexo ainda.</li>}
      </ul>
      {!readOnly && (
        <div className="mt-4">
          <input ref={inputRef} type="file" accept="application/pdf,image/png,image/jpeg,image/webp" className="hidden" onChange={async (e) => { await send(e.target.files?.[0]); e.target.value = ""; }} />
          <div
            role="button" tabIndex={0} aria-label="Anexar arquivo: arraste e solte ou pressione Enter para escolher"
            onClick={() => inputRef.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inputRef.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={async (e) => { e.preventDefault(); setDragging(false); await send(e.dataTransfer.files?.[0]); }}
            className={cn("grid place-items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition focus-visible:outline-none",
              dragging ? "border-primary bg-primary/10" : "border-input hover:border-primary/60",
              remote.uploadsInFlight > 0 && "pointer-events-none opacity-60")}>
            {remote.uploadsInFlight > 0 ? <Loader2 className="size-6 animate-spin text-primary" aria-hidden /> : <Paperclip className="size-6 text-primary" aria-hidden />}
            <span className="font-bold">{remote.uploadsInFlight > 0 ? "Enviando anexo…" : "Arraste um arquivo aqui ou toque para escolher"}</span>
            <span className="text-xs text-muted-foreground">O arquivo recebe um nome aleatório — nada de e-mail ou marca no link.</span>
          </div>
        </div>
      )}
      {remote.attachmentError && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">{remote.attachmentError}</p>}
    </section>
  );
}

function ExportButtons({ answers, attachments = [] }: { answers: Answers; attachments?: AttachmentItem[] }) {
  const exportJson = () => {
    const payload = buildPayload(answers);
    const publicFiles = attachments.filter((f) => f.url).map((f) => ({ nome: f.name, url: f.url }));
    // somente URLs públicas de anexos novos entram na exportação — nunca URLs assinadas ou tokens
    const out = publicFiles.length ? { ...payload, anexos_publicos: publicFiles } : payload;
    const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const el = document.createElement("a");
    el.href = url;
    el.download = `briefing-${String(answers["marca"] ?? "projeto").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    el.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <button type="button" onClick={exportJson} className="choice"><Download className="size-5" aria-hidden /> Exportar JSON</button>
      <button type="button" onClick={() => window.print()} className="choice"><Printer className="size-5" aria-hidden /> Imprimir</button>
    </>
  );
}

function TicketView({ answers, headingRef, tier, onEdit, onFinish, canSubmit, submitting, finishError, uploadsInFlight, attachments }: {
  answers: Answers;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  tier: "guerrilha" | "tech" | "escala" | null;
  onEdit: () => void;
  onFinish: () => void;
  canSubmit: boolean;
  submitting: boolean;
  finishError: string | null;
  uploadsInFlight: number;
  attachments: AttachmentItem[];
}) {
  const q = (id: string) => QUESTIONS.find((x) => x.id === id)!;
  const pointsQ = visibleQuestions(answers).find((x) => x.type === "points");
  const pts = (pointsQ ? answers[pointsQ.id] : undefined) as Record<string, number> | undefined;
  const ptsTotal = pts ? Object.values(pts).reduce((s, n) => s + (Number(n) || 0), 0) : 0;
  const data = isAnswered(q("data_projeto"), answers) ? formatValue(q("data_projeto"), answers) : "A definir";
  const investimento = isAnswered(q("investimento"), answers) ? formatValue(q("investimento"), answers) : "Não definido";
  return (
    <section className="py-6">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Última chamada</p>
      <h1 ref={headingRef} tabIndex={-1} className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Seu passaporte do briefing</h1>
      <div className="mt-8 animate-pop overflow-hidden rounded-[2rem] border-2 border-primary/60 bg-card shadow-pop">
        <div className="flex items-center justify-between gap-3 border-b border-dashed border-border px-6 py-4">
          <span className="flex items-center gap-2 font-display text-xl font-extrabold"><Ticket className="size-6 text-primary" aria-hidden /> Ticket do Show</span>
          <span className="flex items-center gap-2"><span className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Passaporte do Briefing</span><BrandDots /></span>
        </div>
        <div className="grid gap-6 px-6 py-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Marca</p>
            <p className="font-display text-2xl font-extrabold">{(answers["marca"] as string) || "—"}</p>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Projeto</p>
            <p className="text-lg font-bold">{(answers["projeto"] as string) || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Estreia</p>
            <p className="text-lg font-bold">{data}</p>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">Investimento</p>
            <p className="text-lg font-bold">{investimento}</p>
          </div>
        </div>
        {pointsQ && pts && ptsTotal === 100 && (
          <div className="border-t border-dashed border-border px-6 py-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">Prioridades confirmadas</p>
            <div className="flex h-4 overflow-hidden rounded-full bg-muted" aria-hidden>
              {pointsQ.options!.map((o) => {
                const n = pts[o.value] ?? 0;
                return n > 0 ? <div key={o.value} style={{ width: `${n}%`, background: o.color ?? "var(--primary)" }} /> : null;
              })}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {pointsQ.options!.map((o) => (
                <li key={o.value} className="flex items-center gap-1.5">
                  <span aria-hidden className="size-2.5 rounded-full" style={{ background: o.color ?? "var(--primary)" }} />
                  <span className="font-semibold">{o.label}</span> <span className="tabular-nums text-muted-foreground">{pts[o.value] ?? 0}%</span>
                </li>
              ))}
            </ul>
            <p className="sr-only">Distribuição de prioridades: {pointsQ.options!.map((o) => `${o.label} ${pts[o.value] ?? 0} pontos`).join(", ")}.</p>
          </div>
        )}
        <div className="px-6 pb-6"><Stage levels={stageLevels(answers)} tier={tier} label="Seu palco final" /></div>
        <div className="flex items-center justify-between gap-3 border-t border-dashed border-border px-6 py-4">
          <BrandLogo />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">created by makers and doers.</span>
        </div>
      </div>
      <div className="no-print mt-8 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onEdit} className="choice"><Pencil className="size-5" aria-hidden /> Editar respostas</button>
        <ExportButtons answers={answers} attachments={attachments} />
      </div>
      <div className="no-print mt-6">
        <button type="button" onClick={onFinish} disabled={submitting || uploadsInFlight > 0}
          className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-4 text-lg font-extrabold uppercase tracking-wide text-primary-foreground shadow-pop disabled:opacity-60">
          {submitting ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Check className="size-5" aria-hidden />}
          {canSubmit ? (submitting ? "Enviando…" : "Acender os refletores e enviar briefing") : "Concluir rascunho neste dispositivo"}
        </button>
        {!canSubmit && <p className="mt-3 text-sm font-semibold text-warning-foreground">{serverConfigured ? "Você não está conectado: nada será enviado à agência." : "Modo local: nada será enviado à agência. Exporte ou imprima para compartilhar."}</p>}
        {uploadsInFlight > 0 && <p className="mt-3 text-sm font-semibold text-muted-foreground">Aguarde o fim do envio dos anexos antes de concluir.</p>}
        {finishError && <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{finishError}</p>}
        <p className="mt-6 text-sm text-muted-foreground">O briefing orienta a proposta. Escopo, investimento, prazos e responsabilidades serão formalizados em documentos comerciais.</p>
      </div>
    </section>
  );
}

function Review({ answers, headingRef, goto, onTicket, canSubmit, attachmentsNode }: {
  answers: Answers;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  goto: (id: string) => void;
  onTicket: () => void;
  canSubmit: boolean;
  attachmentsNode: React.ReactNode;
}) {
  const al = alerts(answers);
  const qs = visibleQuestions(answers);
  const pend = qs.filter((q) => !isAnswered(q, answers)).length;
  return (
    <section>
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-primary">Revisão</p>
      <h1 ref={headingRef} tabIndex={-1} className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">Confira antes de concluir</h1>
      <div className="mt-6"><Stage levels={stageLevels(answers)} /></div>
      {!canSubmit && <p className="mt-4 rounded-xl bg-warning px-4 py-3 text-sm font-semibold text-warning-foreground">{serverConfigured ? "Você não está conectado: ao concluir, nada será enviado à agência. Entre na tela inicial para enviar." : "Modo local: nada será enviado à agência ao concluir. Exporte ou imprima para compartilhar."}</p>}
      <p className="mt-3 text-muted-foreground">{pend} pendência(s) marcadas como “A definir”. Isso não impede a conclusão.</p>
      {al.length > 0 && (
        <div role="region" aria-label="Alertas" className="mt-6 rounded-2xl border border-warning-foreground/30 bg-warning p-5 text-warning-foreground">
          <p className="mb-2 flex items-center gap-2 font-bold"><AlertTriangle className="size-5" aria-hidden /> Pontos para conferir (não impedem a conclusão)</p>
          <ul className="list-disc space-y-1 pl-6 text-sm">{al.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      )}
      <div className="mt-8 space-y-6">
        {STEPS.map((s) => {
          const items = qs.filter((q) => SCREENS.find((x) => x.id === q.screen)!.step === s.n);
          return (
            <article key={s.n} className="print-break rounded-2xl border bg-card p-5 shadow-card sm:p-6">
              <h2 className="mb-4 font-display text-2xl font-extrabold">{s.n}. {s.phase}</h2>
              <dl className="divide-y">
                {items.map((q) => {
                  const v = formatValue(q, answers);
                  return (
                    <div key={q.id} className="grid gap-1 py-3 sm:grid-cols-[1fr_1.3fr_auto] sm:items-start sm:gap-4">
                      <dt className="text-sm text-muted-foreground">{q.label}</dt>
                      <dd className={cn("whitespace-pre-wrap font-semibold", v === "A definir" && "text-primary")}>{v}</dd>
                      <button type="button" onClick={() => goto(q.screen)} className="no-print justify-self-start text-sm font-bold underline underline-offset-4 hover:text-primary" aria-label={`Editar: ${q.label}`}>Editar</button>
                    </div>
                  );
                })}
              </dl>
            </article>
          );
        })}
      </div>
      {attachmentsNode}
      <div className="no-print mt-10 flex flex-wrap items-center gap-3">
        <button type="button" onClick={onTicket} className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 text-lg font-bold text-primary-foreground shadow-pop">
          <Ticket className="size-5" aria-hidden /> Revisar meu passaporte
        </button>
        <ExportButtons answers={answers} />
      </div>
      <p className="mt-6 text-sm text-muted-foreground">O briefing orienta a proposta. Escopo, investimento, prazos e responsabilidades serão formalizados em documentos comerciais.</p>
    </section>
  );
}
