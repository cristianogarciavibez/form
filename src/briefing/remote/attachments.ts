import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Anexos — dois buckets, duas épocas:
 *
 * - "briefing-attachments-public" (NOVO, público): uploads novos. A leitura do
 *   objeto é pública para quem tiver o link (decisão explícita do usuário); a
 *   UI avisa isso ANTES do upload. Gravação/listagem/remoção seguem restritas
 *   ao dono autenticado com briefing em rascunho (RLS em storage.objects).
 *   Caminho aleatório: <owner>/<briefing>/<uuid>.<ext> — sem e-mail, marca ou
 *   qualquer dado pessoal no nome. A URL pública é persistida e exportada.
 *
 * - "briefing-attachments" (legado, PRIVADO): objetos antigos continuam
 *   privados e acessíveis só por URL assinada curta (60s). Nada é migrado nem
 *   publicado retroativamente.
 *
 * Allowlist MIME e limite de 10MB valem nos dois buckets (ver backend/README.md);
 * nunca HTML/SVG executáveis.
 */
export const ATTACHMENT_BUCKET = "briefing-attachments-public";
export const LEGACY_PRIVATE_BUCKET = "briefing-attachments";
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const ALLOWED_MIME: ReadonlySet<string> = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
]);
const MIME_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
const SIGNED_URL_TTL_SECONDS = 60;

/** Validação na UI (espelha o allowlist do bucket; o bucket é a fronteira real). */
export function validateAttachment(file: { type: string; size: number }): string | null {
  if (!ALLOWED_MIME.has(file.type)) return "Formato não aceito. Use PDF, PNG, JPG ou WebP.";
  if (file.size > MAX_ATTACHMENT_BYTES) return "Arquivo maior que 10 MB.";
  return null;
}

/** Caminho aleatório sem dados pessoais: <owner>/<briefing>/<uuid>.<ext> */
export function attachmentPath(ownerId: string, briefingId: string, mime: string): string {
  return `${ownerId}/${briefingId}/${crypto.randomUUID()}.${MIME_EXT[mime] ?? "bin"}`;
}

export interface AttachmentItem {
  path: string;
  name: string;
  size: number;
  bucket: string;
  /** URL pública (bucket novo) — pode ser persistida e exportada. */
  url: string | null;
}

export async function uploadAttachment(sb: SupabaseClient, path: string, file: File): Promise<{ url: string } | { error: string }> {
  const { error } = await sb.storage.from(ATTACHMENT_BUCKET).upload(path, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) return { error: error.message };
  const { data } = sb.storage.from(ATTACHMENT_BUCKET).getPublicUrl(path);
  return { url: data.publicUrl };
}

/** Lista anexos dos dois buckets: novos (públicos, com URL) e legado privado. */
export async function listAttachments(
  sb: SupabaseClient,
  ownerId: string,
  briefingId: string,
  names?: Record<string, string>,
): Promise<AttachmentItem[]> {
  const prefix = `${ownerId}/${briefingId}`;
  const out: AttachmentItem[] = [];
  const pub = await sb.storage.from(ATTACHMENT_BUCKET).list(prefix, { limit: 100 });
  if (!pub.error) {
    for (const f of pub.data ?? []) {
      if (!f.name || f.name.endsWith("/")) continue;
      const path = `${prefix}/${f.name}`;
      out.push({
        path,
        name: names?.[path] ?? f.name,
        size: (f.metadata as { size?: number } | null)?.size ?? 0,
        bucket: ATTACHMENT_BUCKET,
        url: sb.storage.from(ATTACHMENT_BUCKET).getPublicUrl(path).data.publicUrl,
      });
    }
  }
  const priv = await sb.storage.from(LEGACY_PRIVATE_BUCKET).list(prefix, { limit: 100 });
  if (!priv.error) {
    for (const f of priv.data ?? []) {
      if (!f.name || f.name.endsWith("/")) continue;
      out.push({
        path: `${prefix}/${f.name}`,
        name: f.name.replace(/^[0-9a-f-]{36}-/i, ""),
        size: (f.metadata as { size?: number } | null)?.size ?? 0,
        bucket: LEGACY_PRIVATE_BUCKET,
        url: null,
      });
    }
  }
  return out;
}

export async function removeAttachment(sb: SupabaseClient, bucket: string, path: string): Promise<string | null> {
  const { error } = await sb.storage.from(bucket).remove([path]);
  return error ? error.message : null;
}

/** URL assinada de 60s para o bucket legado privado. Nunca incluir no payload/exportação. */
export async function signedDownloadUrl(sb: SupabaseClient, path: string): Promise<string | null> {
  const { data, error } = await sb.storage.from(LEGACY_PRIVATE_BUCKET).createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  return error ? null : data.signedUrl;
}
