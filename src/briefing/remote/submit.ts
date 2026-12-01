import type { SupabaseClient } from "@supabase/supabase-js";

export type SubmitResult =
  | { ok: true; protocol: string; submittedAt: string }
  | { ok: false; reason: "version_conflict" | "schema_mismatch" | "forbidden" | "not_authenticated" | "error"; message?: string };

function mapError(message: string): SubmitResult {
  for (const code of ["version_conflict", "schema_mismatch", "forbidden", "not_authenticated"] as const) {
    if (message.includes(code)) return { ok: false, reason: code, message };
  }
  return { ok: false, reason: "error", message };
}

/**
 * Envio transacional e idempotente via RPC submit_briefing: o servidor valida
 * dono, versão e schema, gera o protocolo e devolve o protocolo já existente
 * em caso de duplo clique/retry — nunca duplica a submissão.
 */
export async function submitBriefing(
  sb: SupabaseClient,
  args: { id: string; expectedVersion: number; snapshot: unknown; schemaVersion: string },
): Promise<SubmitResult> {
  const { data, error } = await sb.rpc("submit_briefing", {
    _id: args.id,
    _expected_version: args.expectedVersion,
    _payload: args.snapshot,
    _schema_version: args.schemaVersion,
  });
  if (error) return mapError(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as { protocol: string; submitted_at: string } | undefined;
  if (!row?.protocol) return { ok: false, reason: "error", message: "Resposta inesperada do servidor." };
  return { ok: true, protocol: row.protocol, submittedAt: row.submitted_at };
}

/** Reabertura explícita de um briefing enviado (revisão), somente pelo dono. */
export async function reopenBriefing(sb: SupabaseClient, id: string): Promise<string | null> {
  const { error } = await sb.rpc("reopen_briefing", { _id: id });
  return error ? error.message : null;
}
