# Vibez Briefing — backend (Supabase externo)

O app funciona hoje em **modo local honesto**: sem as variáveis do Supabase, nada
sai do navegador e a UI diz isso explicitamente. Esta pasta contém tudo o que é
necessário para ativar o backend real no **projeto Supabase já confirmado pelo
dono** — nunca em outro projeto.

## 1. Vincular o projeto Supabase (ação do usuário, no navegador)

A conexão é OAuth no navegador e **não pode ser feita pelo chat**:

1. Abra o projeto no Lovable → **Settings → General → External Supabase → Connect**.
2. Autorize e escolha o projeto Supabase correto.
3. Após vincular, as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`
   passam a existir e o app detecta a configuração sozinho (sem deploy de código).

## 2. Aplicar as migrations (não destrutivas)

Na ordem, no SQL Editor do Supabase ou via `supabase db push`:

1. `backend/migrations/0001_briefing_core.sql` — tabelas `briefings` e
   `agency_memberships`, RLS (sem acesso anônimo), trigger de imutabilidade
   (dono/status/protocolo/carimbo de envio), RPCs `submit_briefing`
   (transacional, idempotente, valida versão e schema) e `reopen_briefing`.
2. `backend/migrations/0002_briefing_attachments.sql` — políticas de storage
   para o bucket de anexos legado (privado).
3. `backend/migrations/0003_briefing_attachments_public.sql` — políticas de
   storage para o bucket novo de anexos com link público.

## 3. Criar os buckets de anexos (passo manual obrigatório)

SQL em `storage.buckets` é rejeitado; crie pelo dashboard (Storage → New bucket).

**Bucket novo (uploads atuais) — decisão do usuário: link público.**

- Nome: `briefing-attachments-public`
- **Público** (qualquer pessoa com o link lê o arquivo — a UI avisa isso antes do upload)
- Limite de arquivo: **10 MB**
- MIME permitidos: `application/pdf`, `image/png`, `image/jpeg`, `image/webp`
  (sem HTML/SVG executáveis)

Caminhos: `<owner_uuid>/<briefing_uuid>/<uuid_aleatorio>.<ext>` — sem e-mail,
marca ou dados pessoais no nome. A URL pública é persistida e entra na
exportação JSON. Gravação, listagem de metadados e remoção seguem restritas ao
dono autenticado com briefing em rascunho (RLS da migration 0003); a tabela
`public.briefings` nunca é exposta.

**Bucket legado (somente se já existir):** `briefing-attachments`, **privado**,
10 MB, mesma allowlist. Objetos antigos continuam privados e acessíveis por URL
assinada de 60s — não migrar nem publicar retroativamente.

**Remoção de órfãos** (anexos de rascunhos apagados, nos dois buckets): rotina
administrativa com service role — listar objetos cujo `<briefing_uuid>` não
existe mais em `public.briefings` e removê-los. Nunca roda no cliente.

## 4. Autenticação por e-mail (código de 6 dígitos)

No dashboard: **Authentication → Providers → Email** ativo; o app usa
`signInWithOtp` + `verifyOtp` (OTP). Sem senha e sem redirect.

## 5. Equipe da agência (sem auto-concessão)

Membros são inseridos **apenas administrativamente** (SQL com service role ou
dashboard), nunca pelo cliente:

```sql
insert into public.agency_memberships (user_id, role) values ('<uuid-do-usuario>', 'member');
```

Membros leem briefings e anexos; não editam, não se promovem. O primeiro
visitante nunca vira membro automaticamente.

## 6. Verificação pós-setup (obrigatória antes de anunciar "backend ativo")

- [ ] Dois usuários A/B: A não lê nem lista o briefing de B (RLS).
- [ ] Anônimo: `select` em `briefings` e `storage.objects` negado.
- [ ] Membro da agência lê, mas não edita nem se auto-promove.
- [ ] Salvar → refresh → retomar em outro dispositivo autenticado.
- [ ] Envio duplo (duplo clique/retry) devolve o mesmo protocolo, sem duplicar.
- [ ] Falha de rede no envio: nada é marcado como enviado; rascunho intacto.
- [ ] Upload de PDF funciona; HTML/SVG rejeitado (UI e bucket).
- [ ] Bucket público: URL pública lê o objeto sem login; upload/list/delete de
      outro usuário ou anônimo são negados; nome do caminho não contém dados pessoais.
- [ ] Bucket legado privado (se existir): URL assinada expira em 60s; nada foi
      publicado retroativamente.

## 7. Versão do schema

O cliente envia `SCHEMA_VERSION` (atual: **2.3**) e o RPC `submit_briefing`
confere com a versão gravada no rascunho. A 2.3 ampliou os pesos físicos para
feira e evento presencial/híbrido (evento online e "indefinido" seguem sem
pesos) e adicionou a cor opcional da marca. Rascunhos 2.2 continuam válidos:
a sanitização de ramos ocultos acontece no cliente (`buildPayload`) antes do
envio, e o servidor armazena o snapshot já limpo.
