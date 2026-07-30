# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev           # Next.js dev server (port 3000)
npm run dev:mastra    # Mastra Studio — local agent development UI
npm run build         # Production build
npm test              # Node test runner via tsx
npm run typecheck     # tsc --noEmit (no separate lint command)
npm run db:indexes    # Create/update all MongoDB indexes (run after schema changes)
```

Tests live under `tests/**/*.test.ts`. TypeScript strict mode + Zod runtime validation remain the primary correctness mechanisms.

## Architecture Overview

Agency OS is a **human-in-the-loop AI agency platform**. A team of 8 specialized Mastra agents (Sales, Strategist, PM, Designer, Engineer, QA, Content, Ops) processes client work but cannot directly mutate external systems — they must queue an `ApprovalDoc` first, which a human approves through the dashboard before Composio executes it.

### Layers

| Layer | Location | Role |
|---|---|---|
| Dashboard UI | `src/app/` | Next.js App Router pages — overview, projects, approvals, integrations |
| API routes | `src/app/api/` | Lead intake, workflow triggers, approval lifecycle (approve/reject/execute) |
| Agents | `src/mastra/agents/` | 8 role-specific agents sharing `agencyOperatingRules` from `instructions.ts` |
| Tools | `src/mastra/tools/agency-tools.ts` | 4 typed Zod tools agents call: `createLeadTool`, `createProjectTool`, `createTaskTool`, `queueExternalApprovalTool` |
| Workflows | `src/mastra/workflows/` | Mastra workflow orchestration (currently: `lead-to-project`) |
| Persistence | `src/lib/mongodb/` | MongoDB Atlas — sole source of truth for all domain state |
| Integrations | `src/lib/composio/` | Per-user Composio OAuth sessions; execution only happens post-approval |

### Core Data Flow

```
POST /api/workflows/lead-to-project
  → [Step 1] createLead → LeadDoc (status="new")
  → [Step 2] strategist-agent drafts → BriefDoc
  → [Step 3] pm-agent plans → ProjectDoc + MilestoneDocs + TaskDocs
  → [Step 4] persist all to MongoDB

Agent queues action → ApprovalDoc (status="pending")
  → Dashboard /approvals → human approves
  → POST /api/approvals/[id] (intent="execute")
  → executeApproval() → Composio session → external action
  → ApprovalDoc (status="executed") + AgentRunDoc logged
```

### MongoDB Collections & Types

All types are in `src/lib/mongodb/types.ts`. The 10 collections are:

- **leads** / **clients** — intake and converted clients
- **briefs** — strategy briefs produced by the Strategist agent
- **projects** / **milestones** / **tasks** — the project hierarchy
- **artifacts** — deliverables (briefs, proposals, designs, code, docs)
- **agentRuns** — execution logs per agent call
- **integrationConnections** — per-user OAuth state (Composio)
- **approvals** — pending/approved/executed external action queue

Access collections through the typed accessors in `src/lib/mongodb/collections.ts`, not the raw client.

### Mastra Setup

`src/mastra/index.ts` exports the singleton `Mastra` instance. It registers all agents and workflows, and uses `MongoDBStore` + `MongoDBVector` for runtime memory.

Agents are defined in `src/mastra/agents/` — each imports shared `agencyOperatingRules` and a role-specific instruction from `instructions.ts`. All agents use OpenAI (model configurable via `OPENAI_MODEL` env var, defaults to `gpt-4.1`).

### Approval Execution

`src/lib/approvals/execute.ts` contains `executeApproval()` — it looks up the `IntegrationConnectionDoc` for the user, builds a Composio session, and dispatches the queued action. When adding a new Composio toolkit, this is the file to extend.

## Environment Variables

See `.env.example`. Required at runtime:

```
OPENAI_API_KEY
COMPOSIO_API_KEY
MONGODB_URI
MONGODB_DB_NAME=agency_os_v1
AGENCYOS_USER_ID=<your-user-id>
```

## Key Conventions

- **Agents must not call external APIs directly** — use `queueExternalApprovalTool` so the action goes through human review.
- **All MongoDB writes go through typed collection accessors** in `src/lib/mongodb/collections.ts`.
- **API route validation uses Zod** — parse the request body before any DB writes.
- When adding a new agent tool, register it in `src/mastra/tools/agency-tools.ts` and add it to the relevant agent's `tools` array.
- When adding a new MongoDB collection, add the type to `types.ts`, the accessor to `collections.ts`, and the indexes to `indexes.ts` (then run `npm run db:indexes`).
