import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente remoto opcional. Só existe quando as variáveis públicas do Supabase
 * estão configuradas (VITE_SUPABASE_URL + chave publicável). Sem elas o app
 * permanece em modo local honesto — nenhuma chamada de rede é feita.
 * Nunca usar service role aqui: apenas URL + chave publicável, com RLS no banco.
 */
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env["VITE_SUPABASE_ANON_KEY"]) as string | undefined;

export const remoteConfigured = Boolean(url && key);

let cached: SupabaseClient | null = null;

export function getRemoteClient(): SupabaseClient | null {
  if (!remoteConfigured) return null;
  if (!cached) {
    cached = createClient(url!, key!, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    });
  }
  return cached;
}
