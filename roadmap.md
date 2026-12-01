# Operação: O Briefing Inesquecível
- [x] Palco narrativo por respostas, seis fases, welcome com exemplo isolado
- [x] Painel de prioridades com confirmação real
- [x] Slots até 3, fichas de responsabilidade, vibe e pacto opcionais
- [x] Orçamento com slider + valor exato
- [x] Testes e verificação visual desktop/mobile

# Backend real (Supabase externo)
- [x] Migrations versionadas em backend/migrations (RLS, imutabilidade, submit idempotente, storage)
- [x] Camada remota no app: login por código de e-mail, autosave com versão/conflito, envio com protocolo, anexos privados
- [x] Modo local honesto preservado quando não há configuração
- [ ] Usuário vincula o projeto Supabase (Settings → General → External Supabase → Connect) — bloqueio: OAuth no navegador, só o usuário faz
- [ ] Aplicar migrations + criar bucket privado briefing-attachments (passos em backend/README.md)
- [ ] Testes de integração reais (dois usuários, anônimo, agência, retomada, envio duplo, uploads) — só após a conexão
