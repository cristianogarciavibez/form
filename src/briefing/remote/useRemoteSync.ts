import { useCallback, useEffect, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { SCHEMA_VERSION, type Answers } from "../schema";
import { getRemoteClient, remoteConfigured } from "./client";
import { sendEmailCode, signOutRemote, verifyEmailCode } from "./auth";
import { fetchMyBriefing, saveRemoteDraft, type RemoteBriefing } from "./drafts";
import { reopenBriefing, submitBriefing } from "./submit";
import { buildSubmissionSnapshot } from "./payload";
import {
  attachmentPath, listAttachments, removeAttachment, signedDownloadUrl,
  uploadAttachment, validateAttachment, type AttachmentItem,
} from "./attachments";
import { clearDraft, loadDraft } from "../storage";

export type SaveState = "off" | "idle" | "saving" | "saved" | "error" | "conflict";

export interface RemoteUser { id: string; email: string }

interface ApplyFn {
  (answers: Answers, confirmed: Record<string, string>, screen: string, submitted?: { protocol: string; at: string }): void;
}

const SAVE_DEBOUNCE_MS = 1200;
const RETRY_DELAYS = [2000, 4000, 8000];

/**
 * Sincronização remota opcional do briefing. Sem configuração ou sem sessão,
 * tudo permanece local — nenhuma chamada de rede acontece.
 */
export function useRemoteSync(
  state: { answers: Answers; screenId: string; view: string; confirmed: Record<string, string>; hydrated: boolean },
  apply: ApplyFn,
) {
  const sb: SupabaseClient | null = getRemoteClient();
  const [user, setUser] = useState<RemoteUser | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [remote, setRemote] = useState<RemoteBriefing | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("off");
  const [conflictAt, setConflictAt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [protocol, setProtocol] = useState<string | null>(null);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [uploadsInFlight, setUploadsInFlight] = useState(0);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const latest = useRef(state);
  latest.current = state;
  const retries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saving = useRef(false);
  const dirty = useRef(false);
  /** nomes de exibição dos anexos (caminho → nome original); persistidos em meta */
  const attNames = useRef<Record<string, string>>({});

  // ----- sessão -----
  useEffect(() => {
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      if (u) setUser({ id: u.id, email: u.email ?? "" });
    });
    const { data: sub } = sb.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT") return;
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email ?? "" } : null);
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, [sb]);

  // ----- carrega briefing remoto ao autenticar -----
  useEffect(() => {
    if (!sb || !user) { setRemote(null); setSaveState("off"); return; }
    let active = true;
    setSaveState("idle");
    fetchMyBriefing(sb)
      .then((b) => {
        if (!active || !b) return;
        setRemote(b);
        if (b.status === "submitted") {
          setProtocol(b.protocol);
          setSubmittedAt(b.submittedAt);
          apply(b.answers, b.meta?.confirmed ?? {}, b.screen, { protocol: b.protocol!, at: b.submittedAt! });
        }
      })
      .catch(() => setSaveState("error"));
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, user?.id]);

  // ----- autosave remoto com debounce + retry (nunca apaga alterações) -----
  const doSave = useCallback(async () => {
    if (!sb || !user || saving.current) return;
    const s = latest.current;
    if (s.view === "welcome" || (remote?.status === "submitted")) return;
    saving.current = true;
    setSaveState("saving");
    const res = await saveRemoteDraft(sb, {
      id: remote?.id ?? null,
      version: remote?.version ?? 0,
      answers: s.answers,
      screen: s.view === "review" ? "review" : s.screenId,
      meta: { confirmed: s.confirmed, attachmentNames: attNames.current },
    });
    saving.current = false;
    if (res.ok) {
      retries.current = 0;
      dirty.current = false;
      setRemote((r) => ({
        id: res.id, status: "draft", version: res.version,
        answers: s.answers, screen: s.screenId, meta: { confirmed: s.confirmed, attachmentNames: attNames.current },
        submittedAt: null, protocol: null, updatedAt: new Date().toISOString(),
        ...(r?.status === "submitted" ? { status: "submitted" as const } : {}),
      }));
      setSaveState("saved");
      return;
    }
    if (res.reason === "conflict") {
      // Outro dispositivo salvou antes: busca a versão remota e para o autosave até o usuário decidir.
      try {
        const b = await fetchMyBriefing(sb);
        if (b) { setRemote(b); setConflictAt(b.updatedAt); }
      } catch { /* mantém conflito */ }
      setSaveState("conflict");
      return;
    }
    if (retries.current < RETRY_DELAYS.length) {
      const delay = RETRY_DELAYS[retries.current++]!;
      setSaveState("error");
      timer.current = setTimeout(() => void doSave(), delay);
    } else {
      setSaveState("error");
    }
  }, [sb, user, remote?.id, remote?.version, remote?.status]);

  useEffect(() => {
    if (!sb || !user || !state.hydrated || state.view === "welcome" || saveState === "conflict") return;
    if (remote?.status === "submitted") return;
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void doSave(), SAVE_DEBOUNCE_MS);
    return () => { if (timer.current) clearTimeout(timer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sb, user, state.answers, state.screenId, state.view, state.confirmed, state.hydrated, saveState === "conflict"]);

  // ----- autenticação (sempre iniciada pelo usuário na UI) -----
  const sendCode = useCallback(async (email: string) => {
    if (!sb) return "Servidor não configurado.";
    setAuthBusy(true);
    const err = await sendEmailCode(sb, email);
    setAuthBusy(false);
    return err;
  }, [sb]);

  const verifyCode = useCallback(async (email: string, token: string) => {
    if (!sb) return "Servidor não configurado.";
    setAuthBusy(true);
    const err = await verifyEmailCode(sb, email, token);
    setAuthBusy(false);
    return err;
  }, [sb]);

  // Logout limpa caches privados: sessão, estado remoto e o rascunho local deste dispositivo.
  const signOut = useCallback(async () => {
    if (!sb) return;
    await signOutRemote(sb);
    clearDraft();
    attNames.current = {};
    setUser(null); setRemote(null); setSaveState("off");
    setProtocol(null); setSubmittedAt(null); setAttachments([]); setConflictAt(null);
  }, [sb]);

  // ----- conflito: usuário escolhe qual versão vive -----
  const resolveConflict = useCallback(async (choice: "remote" | "local") => {
    if (!sb || !remote) return;
    if (choice === "remote") {
      apply(remote.answers, remote.meta?.confirmed ?? {}, remote.screen);
    }
    // "local": apenas adota a versão remota; o próximo autosave sobrescreve com o conteúdo deste dispositivo.
    setConflictAt(null);
    setSaveState("idle");
  }, [sb, remote, apply]);

  // ----- importação voluntária do rascunho local (nunca sobrescreve remoto existente) -----
  const importLocalDraft = useCallback(async () => {
    if (!sb || !user || remote) return "Já existe um briefing na sua conta.";
    const d = loadDraft();
    if (!d) return "Nenhum rascunho local encontrado.";
    const res = await saveRemoteDraft(sb, { id: null, version: 0, answers: d.answers, screen: d.screen, meta: d.meta });
    if (!res.ok) return res.message ?? "Falha ao importar.";
    setRemote({
      id: res.id, status: "draft", version: res.version, answers: d.answers,
      screen: d.screen, meta: d.meta, submittedAt: null, protocol: null, updatedAt: new Date().toISOString(),
    });
    apply(d.answers, d.meta?.confirmed ?? {}, d.screen);
    return null;
  }, [sb, user, remote, apply]);

  // ----- anexos (bucket público novo + legado privado) -----
  const refreshAttachments = useCallback(async () => {
    if (!sb || !user || !remote) return;
    attNames.current = { ...remote.meta?.attachmentNames, ...attNames.current };
    try { setAttachments(await listAttachments(sb, user.id, remote.id, attNames.current)); }
    catch { setAttachmentError("Não foi possível listar os anexos."); }
  }, [sb, user, remote]);

  useEffect(() => { void refreshAttachments(); }, [refreshAttachments]);

  const upload = useCallback(async (file: File) => {
    if (!sb || !user || !remote || remote.status !== "draft") return "Envio de anexos indisponível.";
    const invalid = validateAttachment(file);
    if (invalid) { setAttachmentError(invalid); return invalid; }
    setAttachmentError(null);
    setUploadsInFlight((n) => n + 1);
    const path = attachmentPath(user.id, remote.id, file.type);
    const res = await uploadAttachment(sb, path, file);
    setUploadsInFlight((n) => n - 1);
    if ("error" in res) { setAttachmentError("Falha no envio do anexo."); return res.error; }
    attNames.current = { ...attNames.current, [path]: file.name };
    await refreshAttachments();
    return null;
  }, [sb, user, remote, refreshAttachments]);

  const removeAtt = useCallback(async (item: AttachmentItem) => {
    if (!sb) return;
    await removeAttachment(sb, item.bucket, item.path);
    const n = { ...attNames.current };
    delete n[item.path];
    attNames.current = n;
    await refreshAttachments();
  }, [sb, refreshAttachments]);

  const openAttachment = useCallback(async (item: AttachmentItem) => {
    if (!sb) return;
    // bucket público: URL pública direta; legado privado: URL assinada de 60s
    const url = item.url ?? (await signedDownloadUrl(sb, item.path));
    if (url) window.open(url, "_blank", "noopener");
  }, [sb]);

  // ----- envio: salva o estado mais recente e submete; idempotente no servidor -----
  const submit = useCallback(async (): Promise<{ ok: boolean; protocol?: string; error?: string }> => {
    if (!sb || !user || submitting) return { ok: false, error: "Envio indisponível." };
    if (uploadsInFlight > 0) return { ok: false, error: "Aguarde o fim do envio dos anexos." };
    setSubmitting(true);
    try {
      const s = latest.current;
      let id = remote?.id ?? null;
      let version = remote?.version ?? 0;

      const saved = await saveRemoteDraft(sb, { id, version, answers: s.answers, screen: "review", meta: { confirmed: s.confirmed, attachmentNames: attNames.current } });
      if (saved.ok) { id = saved.id; version = saved.version; }
      else if (saved.reason === "conflict") {
        const b = await fetchMyBriefing(sb);
        if (!b) return { ok: false, error: "Não foi possível sincronizar antes do envio." };
        id = b.id; version = b.version;
        const again = await saveRemoteDraft(sb, { id, version, answers: s.answers, screen: "review", meta: { confirmed: s.confirmed, attachmentNames: attNames.current } });
        if (!again.ok) return { ok: false, error: "Conflito de versão. Recarregue e tente de novo." };
        version = again.version;
      } else {
        return { ok: false, error: "Falha de rede ao salvar. Suas respostas continuam neste dispositivo." };
      }

      let res = await submitBriefing(sb, { id: id!, expectedVersion: version, snapshot: buildSubmissionSnapshot(s.answers), schemaVersion: SCHEMA_VERSION });
      if (!res.ok && res.reason === "version_conflict") {
        const b = await fetchMyBriefing(sb);
        if (b) res = await submitBriefing(sb, { id: b.id, expectedVersion: b.version, snapshot: buildSubmissionSnapshot(s.answers), schemaVersion: SCHEMA_VERSION });
      }
      if (!res.ok) return { ok: false, error: "O servidor recusou o envio. Nada foi marcado como enviado." };

      setProtocol(res.protocol);
      setSubmittedAt(res.submittedAt);
      const b = await fetchMyBriefing(sb).catch(() => null);
      if (b) setRemote(b);
      return { ok: true, protocol: res.protocol };
    } finally {
      setSubmitting(false);
    }
  }, [sb, user, submitting, uploadsInFlight, remote]);

  // ----- reabertura explícita de um briefing enviado -----
  const reopen = useCallback(async (): Promise<string | null> => {
    if (!sb || !remote) return "Indisponível.";
    const err = await reopenBriefing(sb, remote.id);
    if (err) return err;
    setProtocol(null);
    setSubmittedAt(null);
    const b = await fetchMyBriefing(sb).catch(() => null);
    if (b) setRemote(b);
    return null;
  }, [sb, remote]);

  return {
    configured: remoteConfigured,
    user, authBusy, sendCode, verifyCode, signOut,
    remote, saveState, conflictAt, resolveConflict, importLocalDraft,
    submit, submitting, protocol, submittedAt, reopen,
    attachments, uploadsInFlight, attachmentError, upload, removeAtt, openAttachment,
  };
}
