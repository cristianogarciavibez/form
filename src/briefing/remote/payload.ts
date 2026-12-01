import { buildPayload } from "../logic";
import { SCHEMA_VERSION, type Answers } from "../schema";

/** Protocolo gerado no servidor: VBZ- + 8 hex maiúsculos. */
export const PROTOCOL_RE = /^VBZ-[0-9A-F]{8}$/;

export function isProtocol(x: unknown): x is string {
  return typeof x === "string" && PROTOCOL_RE.test(x);
}

/**
 * Snapshot de envio: somente perguntas aplicáveis (ramos ocultos já foram
 * removidos por buildPayload/cleanValue) + versão do schema para validação
 * no servidor. Nunca inclui tokens, URLs assinadas ou caminhos de anexos.
 */
export function buildSubmissionSnapshot(a: Answers) {
  return { schemaVersion: SCHEMA_VERSION, ...buildPayload(a) };
}
