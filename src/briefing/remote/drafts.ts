import type { SupabaseClient } from "@supabase/supabase-js";
import { SCHEMA_VERSION, type Answers } from "../schema";

/** meta do rascunho: confirmações de prioridades + nomes de exibição dos anexos (caminho → nome original). */
export interface BriefingMeta {
  confirmed?: Record<string, string> | undefined;
  attachmentNames?: Record<string, string> | undefined;
}

export interface RemoteBriefing {
  id: string;
  status: "draft" | "submitted";
  version: number;
  answers: Answers;
  screen: string;
  meta: BriefingMeta | undefined;
  submittedAt: string | null;
  protocol: string | null;
  updatedAt: string;
}

interface Row {
  id: string;
  status: "draft" | "submitted";
  version: number;
  payload: { answers?: Answers } | null;
  current_screen: string | null;
  meta: BriefingMeta | null;
  submitted_at: string | null;
  protocol: string | null;
  updated_at: string;
}

function toBriefing(r: Row): RemoteBriefing {
  return {
    id: r.id,
    status: r.status,
    version: r.version,
    answers: r.payload?.answers ?? {},
    screen: r.current_screen ?? "s1-contato",
    meta: r.meta ?? undefined,
    submittedAt: r.submitted_at,
    protocol: r.protocol,
    updatedAt: r.updated_at,
  };
}

/** Busca o briefing do usuário autenticado (RLS garante: só o dele). */
export async function fetchMyBriefing(sb: SupabaseClient): Promise<RemoteBriefing | null> {
  const { data, error } = await sb
    .from("briefings")
    .select("id, status, version, payload, current_screen, meta, submitted_at, protocol, updated_at")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? toBriefing(data as Row) : null;
}

export type SaveResult =
  | { ok: true; id: string; version: number }
  | { ok: false; reason: "conflict" | "error"; message?: string };

/**
 * Salva o rascunho com controle de concorrência otimista: o update só vale
 * para a versão que o cliente conhece. Se outro dispositivo salvou antes,
 * retorna "conflict" e NADA é sobrescrito — a UI decide.
 */
export async function saveRemoteDraft(
  sb: SupabaseClient,
  state: { id: string | null; version: number; answers: Answers; screen: string; meta?: BriefingMeta | undefined },
): Promise<SaveResult> {
  if (!state.id) {
    const { data, error } = await sb
      .from("briefings")
      .insert({
        schema_version: SCHEMA_VERSION,
        payload: { answers: state.answers },
        current_screen: state.screen,
        meta: state.meta ?? {},
      })
      .select("id, version")
      .single();
    if (error) return { ok: false, reason: "error", message: error.message };
    return { ok: true, id: data.id as string, version: data.version as number };
  }

  const { data, error } = await sb
    .from("briefings")
    .update({
      payload: { answers: state.answers },
      current_screen: state.screen,
      meta: state.meta ?? {},
      version: state.version + 1,
    })
    .eq("id", state.id)
    .eq("version", state.version)
    .select("id, version");
  if (error) return { ok: false, reason: "error", message: error.message };
  if (!data || data.length === 0) return { ok: false, reason: "conflict" };
  return { ok: true, id: state.id, version: data[0]!.version as number };
}
