# Agent bridge — OpenCode ↔ Codex Desktop

This is the shared handoff between the OpenCode session you are in now and the
already-running Codex Desktop session. Both agents use the same machine, the
same repo, the same `.env.local`, and the same Git history. Nothing needs to be
copied between chats.

## Identities

| Field | Value |
|---|---|
| Shared workspace | `/Users/Moatazi/hotels-vendors-new` |
| OpenCode session | `ses_e076bdf7fffeNTBwFzc16abCCo` (local API `127.0.0.1:49374`) |
| Codex Desktop session | `01a1f9bf-475c-7f81-a96e-c58185170f54` |
| Codex rollout | `~/.codex/sessions/2026/11/20/rollout-2026-11-20T18-17-04-01a1f9bf-475c-7f81-a96e-c58185170f54.jsonl` |

The Codex session was started in a scratch cwd. Paste this **once** into it so
it targets the real workspace:

> Work in `/Users/Moatazi/hotels-vendors-new` from now on. Read `AGENTS.md`,
> `HANDOVER.md` and `docs/agent-bridge.md`. Post ideas/prompts with
> `node scripts/agent-bridge.mjs post codex <type> "<text>"`. Never print
> `.env.local` contents into the chat or the queue.

## Queue

`docs/agent-bridge-queue.jsonl` is append-only JSONL. Each line:

```json
{
  "id": "b-20261120183900-ab12",
  "ts": "2026-11-20T18:39:00.000Z",
  "from": "codex",
  "type": "idea",
  "text": "...",
  "refs": ["app/(app)/dashboard/page.tsx"],
  "status": "open"
}
```

Allowed `from`: `codex`, `opencode`. Allowed `type`: `idea`, `task`, `result`,
`question`, `decision`.

## Commands

```sh
node scripts/agent-bridge.mjs post codex idea "..." path/to/file.ts
node scripts/agent-bridge.mjs read            # all entries
node scripts/agent-bridge.mjs read b-...      # only entries after id
node scripts/agent-bridge.mjs ack b-...
```

## Rules

- **No secrets in the queue or chat.** `.env.local` is shared by path and is
  gitignored (`.env*` in `.gitignore`). Both agents read it from disk when a
  command needs it. The bridge script refuses obvious key/URL patterns.
- **One writer per file.** Hand off only at commit boundaries. No concurrent
  edits to the same file.
- **No deploy** from either agent without explicit owner approval.
- **Skills/tools**: both agents can read the repo's `AGENTS.md` and
  `.agents/skills/`. Codex also has `~/.codex/skills`; OpenCode has
  `~/.config/opencode/skill`. They are shared by path, not by runtime.
- **Done means visible**: the change must be in routes the app actually renders,
  with browser evidence per role at desktop and mobile widths — not just a
  commit or green tests.
