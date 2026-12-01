-- Vibez Briefing — anexos privados (políticas sobre storage.objects).
-- Pré-requisito manual (SQL em storage.buckets é rejeitado): criar o bucket PRIVADO
-- "briefing-attachments" com limite de 10MB e allowlist MIME:
--   application/pdf, image/png, image/jpeg, image/webp
-- (sem HTML/SVG executáveis). Ver backend/README.md.
--
-- Caminho obrigatório: <owner_uuid>/<briefing_uuid>/<arquivo>
-- A autorização é vinculada a um briefing existente, do próprio usuário e ainda em rascunho.

-- Upload: somente o dono, dentro do próprio prefixo, vinculado a rascunho seu.
create policy "owner uploads own draft attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'briefing-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.briefings b
      where b.id = ((storage.foldername(name))[2])::uuid
        and b.owner = auth.uid()
        and b.status = 'draft'
    )
  );

-- Leitura: dono ou membro da agência (download sempre via URL assinada curta).
create policy "owner and agency read attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'briefing-attachments'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.has_agency_role(auth.uid())
    )
  );

-- Remoção: somente o dono, enquanto o briefing é rascunho.
create policy "owner deletes own draft attachments"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'briefing-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.briefings b
      where b.id = ((storage.foldername(name))[2])::uuid
        and b.owner = auth.uid()
        and b.status = 'draft'
    )
  );

-- Sem UPDATE de objetos: substituir = remover + enviar de novo.
-- Remoção de órfãos (anexos de rascunhos apagados): rotina administrativa via service_role,
-- documentada em backend/README.md — nunca executada no cliente.
