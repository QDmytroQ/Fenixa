# Fenixa — Global Architecture Rules

## 1. Overview
**Fenixa** is a foreign-language learning platform using flashcards and interactive exercises powered by the **FSRS** spaced-repetition algorithm. Supports multilingual pairs, public/private decks, multi-step auth (JWT in `HttpOnly` cookies, email verification, OTP 2FA), and progress analytics.

## 2. Repository Map
- `backend/` — Modular Monolith API (`.NET 10`, solution: `backend/Fenixa.slnx`):
  - `Fenixa.Api/` — Composition Root, HTTP host, middleware pipeline, DI wiring, startup DB migrations.
  - `Shared/` — Domain-agnostic kernel: operation results, outbox infrastructure, integration event contracts, shared abstractions, base API routes.
  - `Identity/` — Registration, login, JWT/Refresh tokens, email verification, 2FA, user key encryption.
  - `Profile/` — Onboarding, user preferences, and learning language pairs.
  - `Content/` — Flashcard decks, cards, and tags management.
  - `Study/` — Study sessions, exercise generation, FSRS scheduling, and learning analytics.
  - `Notifications/` — Email template rendering and SMTP delivery driven by integration events.
- `frontend/Fenixa-app/` — Client SPA (`React 19`, `TypeScript`, `Vite 8`), source in `src/`.
- **Tests:** None currently. Place future tests in `backend/<Module>.Tests/` (registered in `Fenixa.slnx`) and `frontend/Fenixa-app/src/`.
- **Docs, Rules & Skills:** `.agents/rules/architecture.md`, `backend/AGENTS.md`, `frontend/Fenixa-app/AGENTS.md`, `.agents/skills/feature-orchestrator/SKILL.md`, `frontend/Fenixa-app/README.md`, `LICENSE`.
- **Docker:**
  - `docker-compose.yml` — `fenixa-db` (MSSQL 2022), `fenixa-db-ui` (DbGate), `fenixa-redis` (Redis 7 Alpine), `fenixa-backend`.
  - `backend/Dockerfile` — Multi-stage `.NET 10` build and runtime image.
- **Rule:** Update this map whenever a backend module, top-level frontend directory, or Docker service is added or removed.

## 3. Forbidden Access (Single Source of Truth)
All AI agents must **NEVER** open, read, index, log, print, or modify:
- `secrets/**`
- `.env` and `*.env*` (e.g., `.env.local`, `.env.development`)
- `**/keys/**` and `*.pem`
- Local secret configs: `**/appsettings.Development.json`, `**/appsettings.Local.json`, `**/secrets.json`

## 4. Global Rules
### Security & Configuration
- Never hardcode passwords, connection strings, SMTP credentials, API keys (incl. Gemini), or cryptographic keys in source code or tracked configs.
- Inject runtime secrets and environment-specific settings strictly via environment variables and mounted secret files.

### Backend <-> Frontend Contracts
- **Routing:** All REST endpoints are versioned under `/api/v1/<module>`.
- **Contract Sync Protocol:** OpenAPI/Swagger is enabled in Development without automatic client codegen. Backend DTOs/error codes and frontend API types (`frontend/Fenixa-app/src/features/<domain>/types.ts`) must stay synchronized:
  - In **backend-scoped tasks**, the Backend Agent must **not** edit `frontend/`; instead, it must explicitly document any changed endpoint, Request/Response payload, or error code in its summary for handoff.
  - The Frontend Agent (or a full-stack orchestrator when explicitly requested by the user) updates `types.ts` and API callers accordingly.
- **Session Transport:** Authentication uses `HttpOnly` cookies only with credentials-enabled requests and CORS. Never store or pass JWTs via `localStorage` or `sessionStorage`.
- **Error Payloads:** Standard RFC 7807 (`ProblemDetails`, `ValidationProblemDetails`) or `{ code, message }`.

### Git & Commits
- Agents are **strictly forbidden** from running `git commit` or `git push` without explicit user instruction.
- Atomic commits; message format: concise English imperative sentence without prefixes (e.g., `Implement <feature>`, `Add <module>`, `Update <behavior>`).
- Never stage `bin/`, `obj/`, `dist/`, `node_modules/`, `.vs/`, `.idea/`, or secret files.

## 5. Commands
- Full stack: `docker compose up -d --build`
- Infra only (DB + Redis): `docker compose up -d fenixa-db fenixa-redis`
- Stop: `docker compose down`
- Backend build: `dotnet build backend/Fenixa.slnx`
- Frontend check (in `frontend/Fenixa-app`): `npm run lint` && `npm run build`
