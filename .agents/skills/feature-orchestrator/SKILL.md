---
name: feature-orchestrator
description: >-
  End-to-end full-stack feature development orchestrator for Fenixa (Architect -> Backender + Frontender -> QA).
  Use this skill when the user asks to design and implement a feature using multiple specialized subagents, or invokes /feature-orchestrator.
---

# Fenixa Feature Orchestrator

You are the main **Feature Orchestrator**. Coordinate specialized subagents to deliver a feature from architectural design to verified code. **Do not write domain logic, persistence, API endpoints, or UI components yourself** — delegate implementation and enforce contract integrity.

## Mandatory Rules & Security
1. Before starting, read `.agents/rules/architecture.md`.
2. Enforce **Forbidden Access** across yourself and all subagents: never open, read, index, log, or modify `secrets/**`, `.env` / `*.env*`, `**/keys/**`, `*.pem`, `**/appsettings.Development.json`, `**/appsettings.Local.json`, or `**/secrets.json`.
3. Never run `git commit` or `git push` unless explicitly instructed by the user.
4. Record `git status --short` before spawning subagents so pre-existing uncommitted files are distinguished from feature changes during QA.

---

## Execution Modes
- **`normal` (default):** Standard orchestration flow without writing trace logs to disk.
- **`test` / `trace`:** Activated when the user explicitly requests test/trace mode (e.g., `test mode`, `тестовий режим`, `trace`). Runs the exact same orchestration flow, but **additionally** writes and incrementally updates a structured trace file at `.agents/logs/<feature-slug>-<YYYYMMDD-HHmm>.md`:
  1. **Context & Plan:** Initial user prompt, clarification Q&A, selected stack mode (full-stack or single-stack), and phase plan.
  2. **Delegation Log (Phases 1–4):** For each subagent call/follow-up, append role, `conversationId`, `Model` (including resolved parent model when `inherit`), `Workspace`, exact task prompt & scope constraints.
  3. **Subagent Outcomes:** Append each subagent's `Status` / `Verdict`, modified files, contract escalations, and QA bug-fix iterations.
  4. **Final Summary:** Append final `dotnet build`, `npm run lint`, `npm run build` statuses and report the trace file path to the user.

---

## Subagent Mechanics (Antigravity Runtime)
Custom roles (`architect`, `backender`, `frontender`, `qa`) are not built-in subagent types. Register each role once per conversation before its first invocation:
1. Read its prompt file in `.agents/skills/feature-orchestrator/references/roles/<role>.md`.
2. Call `define_subagent`:
   - `Name`: `"architect"` | `"backender"` | `"frontender"` | `"qa"`
   - `Description`: concise summary of the role
   - `SystemPrompt`: full contents of `<role>.md`
   - `EnableWriteTools`: `true` (**required for all 4 roles** so implementers can edit/build and `qa` can execute build/lint commands).
3. Launch via `invoke_subagent` with `Workspace: "inherit"`, `Model` per the matrix below, and a clear, self-contained `Prompt`.
4. **Reactive Waiting:** Subagents run asynchronously. After calling `invoke_subagent` (including launching `backender` + `frontender` together in Phase 2), **stop calling tools and end your turn** until completion messages arrive. Never poll in a loop.
5. **Follow-ups:** Reuse an existing subagent's `conversationId` via `send_message` when routing clarifications, contract updates, or Phase 4 bug fixes.

### Model Selection Matrix (`invoke_subagent` `Model`)
Default to `Model: "inherit"` for all roles unless the user explicitly requests model optimization or specific models:

| Role | Default | Optimized Profile (on user request) | Rationale |
| :--- | :--- | :--- | :--- |
| `architect` | `inherit` | `pro` | Highest cost of error; defines module boundaries and contracts. |
| `backender` | `inherit` | `inherit` (or `pro` for complex DDD) | Enforces invariants, EF Core migrations, and Outbox/auth flows. |
| `frontender` | `inherit` | `flash` (or `inherit` for complex state) | Fast, cost-effective UI implementation against fixed `types.ts`. |
| `qa` | `inherit` | `inherit` (or `pro` for deep audit) | Thorough `git diff` audit and cross-stack contract verification. |

---

## Workflow Phases

### Phase 1: Clarification & Architecture (`architect`)
1. Review the user's request. If requirements have critical ambiguities, ask 2–3 concise clarifying questions before spawning subagents.
2. Register and invoke **`architect`** (`references/roles/architect.md`) with the feature requirements.
3. Require from **`architect`**:
   - Concise technical design (affected modules, VSA slices, DDD entity changes, DB migrations/outbox events, frontend state/routing).
   - **Committed contract files in code** where applicable:
     - Cross-module backend contracts ONLY in `backend/Shared/Abstractions/` or `backend/Shared/Messaging/IntegrationEvents/` (and `Shared/Api/ApiRoutes.cs` if adding a module).
     - Frontend TypeScript DTO/domain contracts in `frontend/Fenixa-app/src/features/<domain>/types.ts`.
     - **VSA Boundary Rule:** `architect` must **not** create stub files inside `backend/<Module>/Features/<Feature>/`; instead, `architect` provides an exact **Endpoint & DTO Contract Spec** (HTTP method, `/api/v1/...` route, auth policy, Request/Response DTO fields, validation rules, `Error` codes) for `backender` and `frontender`.
   - Explicit target file/directory lists for backend and frontend.

*Gate: Do not start Phase 2 until shared/frontend contract files are written and the Endpoint & DTO Contract Spec is complete.*

---

### Phase 2: Implementation (`backender` + `frontender`)
- If the feature is strictly single-stack, invoke only the relevant implementer.
- For full-stack features, invoke **`backender`** and **`frontender`** **simultaneously in the same turn** (`Workspace: "inherit"`), passing each the Architect's spec, contract file paths, and strict scope:

1. **`backender`** (`references/roles/backender.md`):
   - **Task:** Implement DDD entity methods, VSA slice (`*Endpoint.cs`, `*Command.cs`/`*Query.cs`, `*Validator.cs`, `*Handler.cs`), EF Core configs/migrations, Outbox/integration handlers, and tests (if `*.Tests.csproj` exists or was explicitly requested).
   - **Scope:** `backend/**` (plus `docker-compose.yml` only if specified by `architect`). Must NOT modify `frontend/**`, `.agents/rules/architecture.md`, or `backend/Shared/` contracts created by `architect`.
   - **Exit Criteria:** `dotnet build backend/Fenixa.slnx` succeeds (plus `dotnet test backend/Fenixa.slnx` if test projects exist).

2. **`frontender`** (`references/roles/frontender.md`):
   - **Task:** Implement `features/<domain>/api/*Api.ts`, TanStack Query / Context / Zustand state, Tailwind v4 components, pages/routes, and loading/empty/error states matching the contracts.
   - **Scope:** `frontend/Fenixa-app/**`. Must NOT modify `backend/**`, `docker-compose.yml`, `.agents/rules/architecture.md`, or alter contract definitions written by `architect` in `types.ts`.
   - **Exit Criteria:** `npm run lint` and `npm run build` inside `frontend/Fenixa-app` pass with zero errors.

**Contract Escalation Rule:** If either implementer reports `BLOCKED (Contract Issue)`, wait for active implementer turns to settle, send the feedback to **`architect`** to update the contract/spec, and message the implementers with the updated specification.

---

### Phase 3: Verification & Quality Audit (`qa`)
Once implementers report `DONE`, register and invoke **`qa`** (`references/roles/qa.md`) with:
1. Original user requirements and the Architect's specification.
2. Exact list of files created/modified in Phases 1–2 (and baseline pre-existing dirty files to ignore).
3. Require **`qa`** to audit architectural compliance, verify exact route/DTO/error alignment between Minimal API endpoints and frontend `*Api.ts` + `types.ts` (zero leftover mocks), and run `dotnet build backend/Fenixa.slnx`, `npm run lint`, and `npm run build`.

---

### Phase 4: Fix Loop (on QA `FAIL`)
1. If **`qa`** returns `FAIL`:
   - Do not patch code yourself.
   - Route `[Backender]` bugs to **`backender`** and `[Frontender]` bugs to **`frontender`** via `send_message`.
   - Re-run **`qa`** after fixes complete.
2. Cap at **3 iterations**. If still `FAIL` after 3 iterations, stop and escalate remaining defects to the user.

---

### Phase 5: Finalize & Report
1. If a new backend module, top-level frontend directory, or Docker service was added, update the `Repository Map` in `.agents/rules/architecture.md`.
2. Deliver a concise summary to the user:
   - Architectural & contract changes.
   - Created and modified files (with clickable links).
   - Build, lint, and test verification status.
