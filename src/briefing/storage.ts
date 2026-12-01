import type { Answers } from "./schema";

export const STORAGE_KEY = "vibez-briefing:draft:v2.2";

export interface Draft {
  answers: Answers;
  screen: string;
  updatedAt: string;
  status: "draft" | "completed_local";
  /** metadados locais de UI (ex.: prioridades confirmadas). Opcional: rascunhos antigos continuam válidos. */
  meta?: { confirmed?: Record<string, string> } | undefined;
}

export function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: Draft) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(d)); return true; } catch { return false; }
}

export function clearDraft() {
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
}

import { remoteConfigured } from "./remote/client";

/**
 * Servidor: ativo somente quando as variáveis públicas do Supabase existem
 * (detecção em tempo de execução). Sem configuração, nada é enviado — o app
 * opera apenas em modo local, e a cópia de sucesso remoto nunca aparece.
 */
export const serverConfigured = remoteConfigured;
