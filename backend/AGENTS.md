# Fenixa — Backend Architecture Rules

## 1. Tech Stack (`.csproj`) & Runtime Config
- **Platform:** `.NET 10` (`net10.0`), ASP.NET Core Minimal APIs (`Nullable=enable`, `ImplicitUsings=enable`).
- **Database & ORM:** MS SQL Server 2022, `EF Core 10.0.9` (`SqlServer`, `Design`), `Microsoft.Data.SqlClient 6.1.1`.
- **CQRS & Validation:** `MediatR 14.2.0`, `FluentValidation 11.11.0`.
- **Cache & Messaging:** Redis 7 (`StackExchangeRedis 10.0.9`, `IDistributedCache`, key prefix `Fenixa_`). **No external message brokers** (RabbitMQ/Kafka); async cross-module messaging uses In-Process `MediatR` (`INotification`) — backed by SQL Transactional Outbox in `Content` and `Profile`, and direct post-commit publishing in `Identity`.
- **Auth, CORS & Config:** `JwtBearer 10.0.7` (`RS256` asymmetric RSA PEM keys, tokens read from `HttpOnly` cookies for `Access`, `EmailVerificationScheme`, `TwoFactorAuthScheme`), CORS policy `Fenixa_front` with `AllowCredentials()`. Secrets/settings (`ConnectionStrings__*`, `Smtp__*`, `Jwt__*`) bind strictly via `IConfiguration` / `IOptions<T>`.
- **Domain Libs & Docs:** `FSRS.Core 1.0.7` (`Study`), `MailKit 4.17.0` + `Scriban 7.2.6` (`Notifications`), `Swashbuckle.AspNetCore 10.1.7` + `Microsoft.AspNetCore.OpenApi 10.0.10`.

## 2. Architecture & Module Boundaries
**Modular Monolith + Vertical Slice Architecture (VSA)** with tactical DDD.

### Project Dependencies (`backend/Fenixa.slnx`)
- `Fenixa.Api`: Composition Root only. References all modules, calls `Add<Module>Module(...)` and `Map<Module>Endpoints()`.
- `Shared`: Domain-agnostic kernel (incl. `Shared/Api/ApiRoutes.cs`). Zero references to business modules.
- Business modules (`Identity`, `Profile`, `Content`, `Study`, `Notifications`): Reference **`Shared` ONLY**. Direct cross-module project references are strictly forbidden.
- **Cross-Module Communication:**
  1. *Async:* Integration events from `Shared/Messaging/IntegrationEvents/` (`INotification`).
  2. *Sync (Read-Only):* Narrow interfaces in `Shared/Abstractions/` (e.g., `ICardContentReader`, `IUserInfoReader`) implemented in the data owner's `Integration/` folder.

### Internal Module Layout
- `Domain/` (`Entities/`, `Enums/`, `Constants/`, `Interfaces/`, `DTO/`): Pure business logic, invariants, and state transitions encapsulated inside entity methods (e.g., `Card.UpdateDetails`, `Card.SyncTags`). Zero dependencies on EF Core or ASP.NET Core. Cross-module relations use scalar IDs only (`Guid UserId`, `Guid CardId`) — no cross-module navigation properties.
- `Features/<FeatureName>/`: Isolated vertical slices (`*Endpoint.cs`, `*Command.cs`/`*Query.cs`, `*Validator.cs`, `*Handler.cs`). Endpoints (`RouteGroupBuilder` rooted at `ApiRoutes.<Module>Base`) must stay thin: auth policy check, `ICurrentUserContext`, `IMediator.Send`, and `.ToHttpResult()`. No business logic or `DbContext` usage in endpoints.
- `Persistence/` (`<Module>DbContext.cs`, `Configurations/`, `Migrations/`): Logical isolation via separate SQL schemas (`identity`, `profile`, `content`, `study`) via `HasDefaultSchema(...)`. `Notifications` has no DB. Table mappings live in `IEntityTypeConfiguration<T>`. Querying another module's schema/tables is forbidden.
- `Infrastructure/`: Internal adapters (JWT, hashing, Redis OTP, FSRS, SMTP).
- `Integration/`: `INotificationHandler<T>` implementations for incoming integration events and cross-module read adapters.

## 3. Mandatory Patterns & Conventions
- **Result Pattern (`Shared.OperationResults`):** All `IRequestHandler` implementations return `Result` or `Result<TValue>`. Domain errors use `Error.NotFound`, `Error.Conflict`, `Error.Forbidden`, `Error.Validation`, `Error.Unauthorized` (never throw exceptions for business flow). Mapped via `ResultHttpExtensions.ToHttpResult()`.
- **Transactional Outbox:** Modules implementing `IOutboxDbContext` (`Content`, `Profile`) persist `OutboxMessage` in the same `SaveChangesAsync` transaction as domain changes. `Immediate Dispatch` (`IPublisher.Publish` post-commit with `ProcessedOnUtc` update in `try/catch`) is allowed; `OutboxWorker<TDbContext>` (5s poll, batch size 20) guarantees fallback delivery.
- **Validation Pipeline:** `AbstractValidator<T>` registered in `*ModuleExtensions.cs` runs automatically via `ValidationBehavior<TRequest, TResponse>`, throwing `FluentValidation.ValidationException` on failure.
- **Global Exception Handling (`GlobalExceptionHandler`):** Maps `ValidationException` -> `400` (`ValidationProblemDetails`), unique constraint `DbUpdateException` -> `409` (`ProblemDetails` with `violatedField`), unhandled errors -> `500` (`ProblemDetails`).
- **DB Migrations:** Each `DbContext` tracks history in its own schema: `MigrationsHistoryTable("__EFMigrationsHistory", "<schema>")`.
  - Add migration command: `dotnet ef migrations add <Name> --project backend/<Module> --startup-project backend/Fenixa.Api --output-dir Persistence/Migrations`
  - Never manually edit `*ModelSnapshot.cs` or mix module schemas in one migration. `ApplyDatabaseMigrationsAsync()` runs migrations automatically on startup.

## 4. Role Scope & Verification
- **Allowed Scope (Backend Role):** `backend/**` (including `backend/Dockerfile`), plus `docker-compose.yml` and the `Repository Map` in `.agents/rules/architecture.md` when backend modules or infrastructure services change.
- **Forbidden Scope:** When acting as a Backend Agent or on a backend-scoped task (unless the user explicitly requests a coordinated full-stack change), never create, modify, or delete files in `frontend/`. Strictly obey `Forbidden Access` in `.agents/rules/architecture.md`.
- **Mandatory Verification:**
  - Build: `dotnet build backend/Fenixa.slnx`
  - Test (when test projects exist): `dotnet test backend/Fenixa.slnx`
