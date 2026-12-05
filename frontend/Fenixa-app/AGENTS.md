# Fenixa — Frontend Architecture Rules

## 1. Tech Stack (`package.json`) & Env Config
- **Core & Build:** `react ^19.2.7`, `typescript ~6.0.2`, `vite ^8.1.0`, `@vitejs/plugin-react ^6.0.2`. Public runtime config is read strictly via `import.meta.env.VITE_*`.
- **React Compiler:** Enabled via `babel-plugin-react-compiler ^1.0.0` + `@rolldown/plugin-babel ^0.2.3`.
- **Styling & UI:** **Tailwind CSS v4** (`tailwindcss ^4.3.3`, `@tailwindcss/vite ^4.3.3`, `.dark` class strategy), `framer-motion ^13.2.0`, `lucide-react ^1.41.0`, custom primitives in `src/shared/ui/`. **No external UI component libraries** (no Chakra UI, MUI, etc.).
- **Routing:** `react-router ^8.3.0` (`createBrowserRouter`, `RouterProvider`).
- **HTTP & State:** `axios ^1.19.0`, `@tanstack/react-query ^5.101.4`, `zustand ^5.0.14` + domain Context providers.
- **Linter:** `oxlint ^1.69.0` (`react`, `typescript`, `oxc` plugins).

## 2. Folder Structure (`frontend/Fenixa-app/src/`) & Layer Rules
Strict unidirectional dependency flow (`app` -> `pages` -> `features` -> `shared`):
- `app/`: App composition — `providers.tsx` (`QueryClientProvider` -> `AppSettingsProvider` -> `AuthProvider` -> `StudyProvider` + `ToastViewport`), `router.tsx` (public, service `/confirm-email`, `/two-factor`, `/onboarding`, `/server-error`, and protected routes), `AppLayout.tsx` (auth/onboarding guards, responsive nav, distraction-free mode on `/study`).
- `pages/`: Route-level pages (`DashboardPage`, `DeckLibraryPage`, `StudySessionPage`, `CardFormPage`, `AccountPage`, etc.). Compose features and URL params; no raw `axios` configuration.
- `features/<domain>/` (`auth`, `profile`, `content`, `study`): Isolated business modules:
  - `api/<domain>Api.ts`: Sole HTTP layer over `shared/api/http.ts`. Direct `http.get/post` or raw `axios` calls inside JSX components are forbidden.
  - `components/`: Domain UI and container components.
  - `*Provider.tsx` & `store/`: Session context providers with hooks (`useAuth`, `useAppSettings`, `useStudy`) and local `zustand` stores.
  - `types.ts` & `utils.ts`: Strict API Request/Response DTOs (aligned with backend contracts) and pure helpers.
- `shared/`: Domain-agnostic infrastructure — `api/` (`http.ts`, `authRequestQueue.ts`), `ui/` (`Button`, `Card`, `Modal`, `ThemeToggle`, `toast`, `toastStore`), `constants/`, `utils/` (`cn.ts`, validators).
  - **Strict Isolation Rule:** `shared/` must **never** import from `features/`, `pages/`, or `app/`.
- `assets/`: Static images and graphic assets.

## 3. Coding, Typing & State Conventions
### TypeScript & React Rules
- **`any` is strictly forbidden** (including `as any`). Explicitly type all props, hooks, and API calls (`http.get<ResponseDto>(...)`). Use `unknown` + type narrowing for error payloads.
- Follow `tsconfig.app.json`: always use `import type` (`verbatimModuleSyntax: true`), avoid constructs outside `erasableSyntaxOnly` (no TS `enum` or parameter properties — use union types and `as const`), zero unused variables/parameters.
- **React Compiler Compliance:** Components and hooks must be strictly pure and idempotent during render (`react/rules-of-hooks: error`). Component files must export only components and constants (`react/only-export-components`).

### State Management
- **Server State:** Use `@tanstack/react-query` (`useQuery`, `useMutation`; default `staleTime: 30_000`, `retry: 1`) wrapping `features/<domain>/api/*Api.ts`.
- **Session & App State:** Managed by `AuthProvider` (`'loading' | 'unauthenticated' | 'requires_verification' | 'requires_2fa' | 'authenticated'`), `AppSettingsProvider` (profile settings, `.dark` class on `<html>`, active language pair cached in `localStorage` under `fenixa.app-settings`), and `StudyProvider`.
- **Client UI State:** Complex interactive widget state goes in `zustand` (`features/<domain>/store/`); simple form/toggle state stays in `useState`.

### API, Loading & Error Handling
- Route all requests through `http` (`src/shared/api/http.ts`), which attaches `withCredentials: true` and base URL `import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api/v1'`.
- `401` responses trigger silent single-flight token refresh via `AuthRequestQueue` (`POST /identity/sessions/current/restore`) with automatic state redirects; `5xx` responses redirect to `/server-error`.
- Request errors trigger `showToast` (`toastStore`) by default. Pass `skipGlobalErrorToast: true` and/or `skipAuthRecovery: true` in Axios config when handling errors locally in forms or background auth checks.
- Every async UI must render explicit states: full-screen `SplashScreen` on init, `animate-pulse` skeletons/spinners for loading lists, `disabled` buttons during mutations, and clear empty states.

## 4. Role Scope & Verification
- **Allowed Scope (Frontend Role):** `frontend/Fenixa-app/**`, plus the `Repository Map` in `.agents/rules/architecture.md` if top-level frontend directories change.
- **Forbidden Scope:** When acting as a Frontend Agent or on a frontend-scoped task (unless the user explicitly requests a coordinated full-stack change), never create, edit, or delete files in `backend/` or modify `docker-compose.yml`. Strictly obey `Forbidden Access` in `.agents/rules/architecture.md`.
- **Mandatory Verification** (run inside `frontend/Fenixa-app`):
  - Lint: `npm run lint`
  - Type-check & Build: `npm run build`
