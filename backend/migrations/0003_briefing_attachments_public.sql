-- Vibez Briefing — anexos com LINK PÚBLICO (decisão explícita do usuário, 2026-11).
-- Pré-requisito manual (SQL em storage.buckets é rejeitado): criar o bucket PÚBLICO
-- "briefing-attachments-public" com limite de 10MB e allowlist MIME:
--   application/pdf, image/png, image/jpeg, image/webp
-- (sem HTML/SVG executáveis). Ver backend/README.md.
--
-- Modelo: a LEITURA do objeto é pública para quem tiver o link (o bucket público
-- serve os objetos sem autenticação). GRAVAÇÃO, LISTAGEM de metadados e REMOÇÃO
-- continuam restritas ao dono autenticado, vinculadas a um briefing seu em rascunho.
-- Caminhos são UUIDs aleatórios (<owner>/<briefing>/<uuid>.<ext>) — sem e-mail,
-- marca ou dados pessoais — e a tabela public.briefings NÃO é exposta.
--
-- O bucket legado privado "briefing-attachments" (migration 0002) NÃO é alterado:
-- objetos antigos continuam privados, sem migração automática.

-- Upload: somente o dono, dentro do próprio prefixo, vinculado a rascunho seu.
create policy "owner uploads own draft public attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'briefing-attachments-public'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.briefings b
      where b.id = ((storage.foldername(name))[2])::uuid
        and b.owner = auth.uid()
        and b.status = 'draft'
    )
  );

-- Listagem de metadados: dono ou membro da agência.
-- (A leitura do objeto em si é pública pelo bucket; esta política rege o LIST.)
create policy "owner and agency list public attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'briefing-attachments-public'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_agency_role(auth.uid())
    )
  );

-- Remoção: somente o dono, enquanto o briefing é rascunho.
create policy "owner deletes own draft public attachments"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'briefing-attachments-public'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.briefings b
      where b.id = ((storage.foldername(name))[2])::uuid
        and b.owner = auth.uid()
        and b.status = 'draft'
    )
  );

-- Sem UPDATE de objetos: substituir = remover + enviar de novo.
-- Remoção de órfãos: rotina administrativa via service_role (ver README), nunca no cliente.
