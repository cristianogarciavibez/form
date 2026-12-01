import { describe, expect, it } from "vitest";
import { buildSubmissionSnapshot, isProtocol } from "./payload";
import { visibleQuestions } from "../logic";
import { SCHEMA_VERSION, type Answers } from "../schema";

describe("snapshot de envio", () => {
  it("carrega a versão do schema para validação no servidor", () => {
    const snap = buildSubmissionSnapshot({ marca: "Acme", projeto: "Lançamento" });
    expect(snap.schemaVersion).toBe(SCHEMA_VERSION);
    expect(snap.versao).toBe(SCHEMA_VERSION);
  });

  it("inclui somente perguntas aplicáveis (ramo campanha sem telas de feira)", () => {
    const a: Answers = { tipo: "campanha", marca: "Acme" };
    const snap = buildSubmissionSnapshot(a);
    const ids = snap.etapas.flatMap((e) => e.respostas.map((r) => r.id));
    const applicable = new Set(visibleQuestions(a).map((q) => q.id));
    for (const id of ids) expect(applicable.has(id)).toBe(true);
  });

  it("troca de tipo não vaza dados de ramo oculto no snapshot", () => {
    // respondeu como feira, depois mudou para campanha: dados de feira ficam no rascunho, mas não no envio
    const a: Answers = { tipo: "campanha", feira_nome: "Expo Center", feira_metragem: "50" };
    const snap = buildSubmissionSnapshot(a);
    const ids = snap.etapas.flatMap((e) => e.respostas.map((r) => r.id));
    expect(ids).not.toContain("feira_nome");
    expect(ids).not.toContain("feira_metragem");
  });

  it("não contém tokens, URLs assinadas ou caminhos de anexos", () => {
    const snap = buildSubmissionSnapshot({ marca: "Acme", referencias_links: "https://exemplo.com/ref" });
    const raw = JSON.stringify(snap);
    expect(raw).not.toMatch(/token/i);
    expect(raw).not.toContain("briefing-attachments");
  });
});

describe("protocolo", () => {
  it("aceita o formato gerado no servidor", () => {
    expect(isProtocol("VBZ-1A2B3C4D")).toBe(true);
  });
  it("rejeita formatos inválidos", () => {
    expect(isProtocol("VBZ-xyz")).toBe(false);
    expect(isProtocol("12345")).toBe(false);
    expect(isProtocol(null)).toBe(false);
  });
});
