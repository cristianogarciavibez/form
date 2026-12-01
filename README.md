# Vibe Quest Briefing

Formulário gamificado em seis etapas para projetos de eventos, experiências e campanhas. No modo local, é possível retomar o rascunho no mesmo navegador, revisar as respostas, exportar o briefing em JSON e imprimir.

## Desenvolvimento local

Com Node.js 22.12+ e Bun instalados:

```sh
bun install --frozen-lockfile
bun run dev
```

O terminal informa o endereço local. Execute `bun run test` para rodar os testes.

## Hospedagem

O projeto usa TanStack Start com renderização no servidor. Use um host que execute a saída Nitro. Para um servidor Node:

```sh
NITRO_PRESET=node-server bun run build
node .output/server/index.mjs
```

No PowerShell, defina `$env:NITRO_PRESET = "node-server"` antes de executar a compilação.

## Login, anexos e envio

Para habilitar o backend, copie `.env.example` para `.env` e configure a URL e a chave publicável do projeto Supabase escolhido. Na hospedagem, forneça as mesmas variáveis no ambiente de build.

Consulte [a documentação do backend](backend/README.md) para configurar autenticação por código de e-mail, tabelas, permissões e buckets. Esta cópia inclui também as migrations da integração mais recente do Lovable em `supabase/migrations/`. Para um Supabase existente, confira as migrations já aplicadas e use a sequência correspondente ao projeto de destino. Verifique o login, o envio e a reabertura de um briefing, a retomada em outro dispositivo e o upload antes de usar o backend com clientes.
