<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Briefing questions, screens and conditions live only in `src/briefing/schema.ts`; UI, progress, validation, alerts and payload derive from it in `src/briefing/logic.ts` — keeps the form schema-driven and testable.
- Hidden branches stay in the local draft but are stripped by `cleanValue`/`buildPayload`; never send or count them — user requirement for type switching.
- Success copy "Pronto. Agora é com a gente!" only renders when `serverConfigured` is true and real persistence succeeded; local mode says "Rascunho concluído neste dispositivo".
- `STEPS[].title` stays the stable v2.2 export title; narrative names live in `phase`/`element` — keeps JSON export unchanged.
- Remote sync lives in `src/briefing/remote/` and self-activates only when `VITE_SUPABASE_URL` + publishable key exist (runtime detection in `remote/client.ts`); without them the app stays in honest local mode — never fake a backend.
- SQL migrations are versioned in `backend/migrations/` (not `supabase/migrations/`, which stays locked until a database is connected); setup steps live in `backend/README.md`.
- Submission goes through the `submit_briefing` RPC (server-validated, idempotent, version-checked); the client never writes `status`/`protocol` directly — the `guard_briefing_immutables` trigger enforces it.
