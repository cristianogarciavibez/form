import { describe, it, expect } from "vitest";
import { QUESTIONS } from "./schema";
import { toggleMulti, distributeEqually, pointsTotal, screenErrors, visibleScreens, buildPayload, alerts, visibleOptions, isAnswered } from "./logic";

const q = (id: string) => QUESTIONS.find((x) => x.id === id)!;

describe("seleção", () => {
  it("objetivos aceita no máximo 3", () => {
    let v: string[] = [];
    for (const x of ["leads", "vendas", "lancamento", "educacao"]) v = toggleMulti(q("objetivos"), v, x);
    expect(v).toEqual(["leads", "vendas", "lancamento"]);
  });
  it("opção exclusiva limpa as demais e vice-versa", () => {
    let v = toggleMulti(q("materiais"), ["brandbook", "planta"], "nenhum");
    expect(v).toEqual(["nenhum"]);
    v = toggleMulti(q("materiais"), v, "brandbook");
    expect(v).toEqual(["brandbook"]);
  });
});

describe("pontos", () => {
  it("distribuir igualmente soma 100", () => {
    expect(pointsTotal(distributeEqually(["a", "b", "c", "d", "e"]))).toBe(100);
  });
  it("soma diferente de 100 gera erro", () => {
    const a = { tipo: "ativacao", pesos_ativacao: { cenografia: 50, interatividade: 30 } };
    expect(screenErrors("s3-pesos", a)["pesos_ativacao"]).toMatch(/exatamente 100/);
    expect(isAnswered(q("pesos_ativacao"), a)).toBe(false);
  });
});

describe("fluxos por tipo", () => {
  it("campanha mostra pesos e oculta local, infra, montagem e catering", () => {
    const a = { tipo: "campanha" };
    const ids = visibleScreens(a).map((s) => s.id);
    expect(ids).toContain("s3-pesos");
    expect(ids).not.toContain("s1-local");
    expect(ids).not.toContain("s4-infra");
    const ops = visibleOptions(q("escopo"), a).map((o) => o.value);
    expect(ops).not.toContain("producao");
    expect(ops).not.toContain("catering");
  });
  it("feira exibe pesos físicos, local e infra", () => {
    const ids = visibleScreens({ tipo: "feira" }).map((s) => s.id);
    expect(ids).toContain("s3-pesos");
    expect(ids).toContain("s1-local");
    expect(ids).toContain("s4-infra");
  });
  it("evento presencial/híbrido exibe pesos físicos; online não", () => {
    expect(visibleScreens({ tipo: "evento", evento_formato: "presencial" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "evento", evento_formato: "hibrido" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "evento" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "evento", evento_formato: "online" }).some((s) => s.id === "s3-pesos")).toBe(false);
    expect(visibleScreens({ tipo: "indefinido" }).some((s) => s.id === "s3-pesos")).toBe(false);
  });
  it("mudar evento para online remove pesos do payload", () => {
    const a = { tipo: "evento", evento_formato: "online", pesos_ativacao: { cenografia: 100 } };
    expect(JSON.stringify(buildPayload(a))).not.toContain("pesos_ativacao");
  });
  it("mudar de feira para campanha não envia dados ocultos", () => {
    const a = { tipo: "campanha", feira_nome: "Expo X", local: "definido", escopo: ["catering", "conteudo"], pesos_ativacao: { cenografia: 100 } };
    const json = JSON.stringify(buildPayload(a));
    expect(json).not.toContain("Expo X");
    expect(json).not.toContain("catering");
    expect(json).not.toContain("pesos_ativacao");
    expect(json).toContain("conteudo");
  });
});

describe("validação e alertas", () => {
  it("exige e-mail ou telefone, mas não bloqueia Não sei", () => {
    const base = { marca: "M", projeto: "P", responsavel: "R", cidade: "__nao_sei" };
    expect(screenErrors("s1-contato", base)["email"]).toBeTruthy();
    expect(Object.keys(screenErrors("s1-contato", { ...base, telefone: "11999" }))).toHaveLength(0);
  });
  it("alerta datas incoerentes", () => {
    const a = { tipo: "feira", data_evento: "2030-05-10", data_montagem: "2030-05-12" };
    expect(alerts(a, new Date("2026-01-01")).some((x) => x.includes("incoerentes"))).toBe(true);
  });
});

import { pointsFingerprint, isPointsConfirmed, pointsStatus, budgetToSlider, sliderToBudget, budgetTier, budgetTierKey, BUDGET_MAX, stageLevels } from "./logic";

describe("jornada interativa", () => {
  it("confirmação de prioridades é invalidada ao editar", () => {
    const v = { cenografia: 40, interatividade: 30, brindes: 10, conteudo: 10, tecnologia: 10 };
    const conf = { pesos_ativacao: pointsFingerprint(v) };
    expect(isPointsConfirmed(conf, "pesos_ativacao", v)).toBe(true);
    expect(isPointsConfirmed(conf, "pesos_ativacao", { ...v, cenografia: 35, brindes: 15 })).toBe(false);
    expect(isPointsConfirmed({}, "pesos_ativacao", v)).toBe(false);
  });
  it("saldo informa faltam / retire / tudo certo", () => {
    expect(pointsStatus(0).text).toBe("Faltam 100 pontos");
    expect(pointsStatus(110).text).toBe("Retire 10 pontos");
    expect(pointsStatus(100).kind).toBe("ok");
  });
  it("pesos físicos: ativação, feira e evento não-online; campanha tem painel próprio", () => {
    expect(visibleScreens({ tipo: "feira" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "evento" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "ativacao" }).some((s) => s.id === "s3-pesos")).toBe(true);
    expect(visibleScreens({ tipo: "campanha" }).some((s) => s.id === "s3-pesos")).toBe(true);
  });
  it("orçamento acima do máximo do slider não é truncado", () => {
    expect(budgetToSlider(12_000_000)).toBe(1000);
    const p = buildPayload({ investimento: { mode: "valor", value: "12000000" } });
    const r = p.etapas.flatMap((e) => e.respostas).find((x) => x.id === "investimento")!;
    expect(r.valor).toEqual({ mode: "valor", value: "12000000" });
    expect(sliderToBudget(1000)).toBe(BUDGET_MAX);
  });
  it("faixas de orçamento são metáforas", () => {
    expect(budgetTier(0)).toBeNull();
    expect(budgetTier(80_000)).toBe("Verba de guerrilha");
    expect(budgetTier(500_000)).toBe("Estrutura com tecnologia");
    expect(budgetTier(2_000_000)).toBe("Produção de grande escala");
    expect(budgetTierKey(80_000)).toBe("guerrilha");
    expect(budgetTierKey(500_000)).toBe("tech");
    expect(budgetTierKey(2_000_000)).toBe("escala");
  });
  it("vibe de festival não sobrescreve personalidade", () => {
    const p = buildPayload({ personalidade: ["premium"], vibe_festival: "rock" });
    const rs = p.etapas.flatMap((e) => e.respostas);
    expect(rs.find((x) => x.id === "personalidade")!.valor).toEqual(["premium"]);
    expect(rs.find((x) => x.id === "vibe_festival")!.valor).toBe("rock");
  });
  it("palco acende só com respostas, começando vazio", () => {
    expect(stageLevels({}).every((n) => n === 0)).toBe(true);
    expect(stageLevels({ marca: "X" })[0]).toBeGreaterThan(0);
  });
});
