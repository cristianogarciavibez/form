import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Autenticação por e-mail com código de 6 dígitos (OTP). Sem senha e sem
 * redirecionamento: o código chega por e-mail e é digitado na própria tela.
 * O login é sempre iniciado explicitamente pelo usuário na UI.
 */
export async function sendEmailCode(sb: SupabaseClient, email: string): Promise<string | null> {
  const { error } = await sb.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: true },
  });
  return error ? error.message : null;
}

export async function verifyEmailCode(sb: SupabaseClient, email: string, token: string): Promise<string | null> {
  const { error } = await sb.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: "email" });
  return error ? error.message : null;
}

export async function signOutRemote(sb: SupabaseClient): Promise<void> {
  await sb.auth.signOut();
}
