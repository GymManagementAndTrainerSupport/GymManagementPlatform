# Backend Implementation Plan — Person 3 (Modular Monolith)

**Reference:** Software Requirements Specification (SRS) Version 2.0 (4 December 2026)  
**Target Service:** `gym_services` (NestJS Modular Monolith)  
**Owner:** Person 3 | **Reviewer:** Person 4

---

## 1. Scope & Module Ownership

As **Person 3**, you own **8 backend modules** (Module 0 Shared Core + 7 domain modules) and review **Person 4's** and **Person 5's** modules.

| Phase | Module | Target Folder | Current Folder | Priority Focus |
| :--- | :--- | :--- | :--- | :--- |
| **1** | **0. Shared Core** | `src/core/{common,config,database,auth,tenancy,logging,validation,messaging,redis}` | Done | Foundation (`Must`) |
| **2** | **1. Account & Access** | `src/modules/account` | `src/modules/identity` (rename) | `FR-ACC-01..16` (`Must`) |
| **2** | **2. Gym & Branch** | `src/modules/gym` | `src/modules/tenant` (rename) | `FR-GYM-01..12` (`Must`) |
| **3** | **3. Platform Subscription** | `src/modules/platform-subscription` | *To create* | `FR-PKG-01..10` (`Must`), `11` (`Should`) |
| **3** | **5. Payment** | `src/modules/payment` | *To create* | `FR-PAY-01..08` (`Must`) |
| **4** | **12. Notification** | `src/modules/notification` | *To create* | `FR-NOT-01..10` (`Must`), `11..14` (`Should`) |
| **4** | **14. Directory** | `src/modules/directory` | *To create* | `FR-DIR-01..07` (`Must`), `08..09` (`Should`), `10` (`Could`) |
| **5** | **13. Reporting** | `src/modules/reporting` | *To create* | `FR-RPT-01..10` (`Must`), `11..12` (`Should`) |

> **Note on Stack Alignment:** The SRS v2.0 mentions TypeORM + Jest, while `gym_services` is currently configured with **Prisma** and **Vitest + Supertest**. This plan uses the existing Prisma + Vitest setup while keeping all SRS architectural rules (NFR-01..21) intact.

---

## 2. Architectural Rules (Enforced Across All Phases)

1. **Strict Module Boundaries (NFR-11):**
   - Each module owns its Prisma models/queries, repositories, services (use cases), DTOs, and controllers.
   - Modules **never** query another module's tables directly; cross-module calls go through **exported NestJS services** or **domain events**.
2. **Multi-Tenant Isolation (NFR-03):**
   - Every tenant-scoped use case receives `gymId`, `branchIds`, `userId`, and `role`.
   - Every database query filters by `gymId` and/or runs inside `withTenantRls(prisma, gymId, ...)`.
   - Automated tests must prove **Gym A cannot read Gym B's data**.
3. **Security & Tokens (NFR-01, NFR-02):**
   - Passwords hashed with **Argon2id** (`argon2`), never logged.
   - Access tokens: **RS256 JWT** (15-minute TTL).
   - Refresh tokens: **30-day TTL**, stored **hashed**, rotated on every refresh (`FR-ACC-02`).
4. **Money & Immutability (NFR-04, NFR-05):**
   - Money stored with 2 decimals in **ETB** (`Decimal(12, 2)`), serialized as strings in API responses.
   - Payment, attendance, and audit records are **never updated or deleted**; corrections create void/reversal records.
5. **OpenAPI / Swagger First (FR-WEB-04):**
   - Use `@nestjs/swagger` across all controllers and DTOs (`/docs` and `/openapi.json`) with URI API versioning (`/api/v1/...`) so `gym_portal` and future clients can evolve safely.
6. **100-Year Maintainability & Strict Clean Architecture:**
   - **Framework-Independent Core:** Each module uses strict Clean Architecture (`domain/` → `application/` → `infrastructure/` → `presentation/`). `domain/` and `application/` have **zero** dependencies on NestJS, Prisma, Redis, or HTTP—if any framework or ORM is replaced decades from now, business logic and use cases survive untouched.
   - **Ports & Adapters:** `application/` defines repository/provider interfaces (`ports/`); `infrastructure/` implements them (Prisma, Redis, Chapa, Telegram, LLM).
   - **Enforced Boundaries:** Enforce layer and cross-module import rules via `eslint-plugin-boundaries` so `domain/` cannot import `infrastructure/` or frameworks, and modules can only import another module's `index.ts`.
   - **Minimal Comments:** Keep comments minimal and focused strictly on non-obvious *why* invariants.
   - **Zero Boilerplate in `common/`:** Centralize all standard HTTP responses (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500`), `problem+json` error schemas, pagination wrappers, and `AppError` factories in `src/modules/common/` so no module repeats status codes or response boilerplate.
7. **Mandatory Redis Usage (NFR-16):**
   - Caching (`directory`, `reporting`), rate limiting (`FR-ACC-11`), short-lived tokens (Telegram link codes, QR tokens), **BullMQ** job queues, and **Socket.IO Redis adapter**.

---

## 3. Phase-by-Phase Implementation Plan

### Phase 1: Foundation — Module 0 (Shared Core) *(Current Focus)*
**Goal:** Establish a 100-year Clean Architecture Shared Core with Swagger, API versioning, reusable HTTP/error primitives, enforced module boundaries, security guards, Redis/BullMQ, and WebSocket base.

#### 1.1 Dependencies & Environment (`src/modules/config/`)
- Install `argon2`, `@nestjs/jwt`, `@nestjs/bullmq`, `bullmq`, `@socket.io/redis-adapter`, `@nestjs/event-emitter`.
- Global, Zod-validated `ConfigModule` (`PORT`, `NODE_ENV`, `DATABASE_URL`, `REDIS_HOST`, `REDIS_PORT`, `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `CHAPA_SECRET_KEY`, `TELEGRAM_BOT_TOKEN`, `SMTP_*`).

#### 1.2 Reusable Common Primitives (`src/modules/common/`)
Centralize all HTTP/Swagger/error boilerplate so every module imports them instead of rewriting `200`/`400`/`401`/`403`/`404`/`409`:
- **Pure Domain Primitives (`domain/`):** `Result<T, E>`, `AppError`, and `Errors` factory (`Errors.badRequest()`, `Errors.unauthorized()`, `Errors.forbidden()`, `Errors.notFound()`, `Errors.conflict()`, `Errors.unprocessable()`, `Errors.tooManyRequests()`, `Errors.internal()`).
- **Standard Swagger DTOs (`presentation/dto/`):** `ProblemDetailsDto` (`application/problem+json`), `PaginatedResponseDto<T>`, `PaginationQueryDto`, `MessageResponseDto`.
- **Composite Swagger Decorators (`presentation/decorators/`):**
  - `@ApiStandardErrors()` — attaches `400`, `401`, `403`, `404`, `422`, `500` `ProblemDetailsDto` schemas in one decorator.
  - `@ApiOkResponseSchema(Dto)` / `@ApiCreatedResponseSchema(Dto)` / `@ApiPaginatedResponse(Dto)` — reusable `200` / `201` Swagger response wrappers.
- **`ProblemDetailsFilter` (`presentation/filters/`):** Global exception filter mapping `AppError`, `HttpException`, Zod validation errors, and unexpected errors to `application/problem+json` with `correlationId` (`NFR-14`).
- **Shared Pure Utilities (`domain/utils/`):** ETB decimal money helpers (`NFR-05`) and UTC/timezone helpers (`NFR-06`).

#### 1.3 Swagger & App Bootstrap (`src/main.ts`)
- Configure `@nestjs/swagger` (`SwaggerModule.setup('docs', ...)` and `/openapi.json`) with Bearer JWT auth scheme.
- Enable global URI versioning (`/api/v1/...`), `ZodValidationPipe`, `ProblemDetailsFilter`, and CORS.

#### 1.4 Structured Logging (`src/modules/logging/`, `NFR-13`)
- Configure `nestjs-pino` with `x-correlation-id` propagation and automatic `gymId` + `userId` bindings from `TenantContext`.

#### 1.5 Redis, BullMQ & WebSocket Base (`src/modules/redis/`, `src/modules/messaging/`, `NFR-16`)
- Global `RedisModule` providing `ioredis` client, cache port/adapter (`get`/`set`/`del`), and sliding-window rate-limiter.
- Register `BullModule.forRootAsync(...)` for background queues.
- Base `RedisIoAdapter` for Socket.IO and typed event bus (`EventBusPort` + `EventEmitter2` adapter).

#### 1.6 Auth, Tenancy & RBAC (`src/modules/auth/`, `src/modules/tenancy/`, `NFR-02`, `NFR-03`)
- `TenantContext` (`AsyncLocalStorage`) holding `userId`, `gymId`, `role`, `branchIds`, `correlationId`.
- `JwtAuthGuard` (RS256 verification + `@Public()` support), `RolesGuard` + `@Roles(...)`, `@CurrentUser()`, `@ActiveGym()`.

#### 1.7 Clean Architecture Module Template & Alignment
- Rename `src/modules/identity` → `src/modules/account` and `src/modules/tenant` → `src/modules/gym`, structured with:
```plaintext
src/modules/<module>/
├── domain/              # Pure TS: entities, value objects, business rules (zero framework imports)
├── application/
│   ├── use-cases/       # Application actions
│   └── ports/           # Abstract interfaces for repositories & external services
├── infrastructure/      # Prisma repositories & external adapters implementing ports
├── presentation/        # Thin NestJS controllers & Zod/Swagger DTOs
├── <module>.module.ts
└── index.ts             # Public API only (NFR-11)
```
- Configure `eslint-plugin-boundaries` to enforce Clean Architecture layer rules and cross-module isolation automatically.

**Phase 1 Verification:**
- `pnpm run build` succeeds cleanly.
- `pnpm test` and `pnpm test:e2e` pass without a live PostgreSQL instance, including unit tests for `Errors`, `ProblemDetailsFilter`, `JwtAuthGuard`, `RolesGuard`, `TenantContext`, and `ConfigModule`.
- `pnpm run lint` passes with 0 warnings/errors and enforces layer boundaries.
- `/docs` (Swagger UI) and `/openapi.json` expose `/api/v1` endpoints with shared `200`/`400`/`401`/`403`/`404`/`500` schemas.

---

### Phase 2: Accounts & Gyms (`account` & `gym`)
**Goal:** Enable user authentication, multi-gym role switching, gym onboarding, branch management, and public profile/FAQ setup.

#### Module 1: Account & Access (`src/modules/account`)
- **Prisma Models:** `User`, `GymRelationship` (`userId`, `gymId`, `role`, `branchIds`, `isActive`), `RefreshToken` (`tokenHash`, `userId`, `expiresAt`, `revokedAt`), `PasswordResetToken`, `InviteToken`.
- **Must Requirements (`FR-ACC-01..08, 11..16`):**
  - Email or phone + password login (`argon2id`) with per-IP & per-account Redis rate limiting (`FR-ACC-01`, `FR-ACC-11`).
  - RS256 access token (15m) + rotating hashed refresh token (30d) + logout revocation (`FR-ACC-02`, `FR-ACC-03`).
  - Forgot/reset password via email token; email invite acceptance; phone-only temporary password with forced change on first login (`FR-ACC-04..06`).
  - Profile view/update & password change (`FR-ACC-07`).
  - Staff management: Owner manages Managers; Manager manages Receptionists & Trainers + branch assignments (`FR-ACC-08`).
  - Multi-gym relationships & active gym/role switcher endpoint issuing a scoped token (`FR-ACC-13`, `FR-ACC-14`, `FR-ACC-16`).
  - Block deactivated accounts immediately and revoke refresh tokens (`FR-ACC-15`).
- **Exported Service (`AccountService`):** `findUserById`, `getUserRelationships`, `createMemberAccount`, `validateStaffMembership`.

#### Module 2: Gym & Branch (`src/modules/gym`)
- **Prisma Models:** `Gym` (with `code`, `timezone` default `Africa/Addis_Ababa`, `status`, `primaryColor`, `secondaryColor`, `logoUrl`, `description`, `services`), `Branch`, `BranchOpeningHour`, `JoinInquiry`, `GymPolicyFaq`.
- **Must Requirements (`FR-GYM-01..12`):**
  - Guest gym registration (creates Owner account + Gym + initial Branches + pending subscription) (`FR-GYM-01`).
  - Unique 3-letter gym code suggestion & validation (`FR-GYM-02`).
  - Admin gym listing by status + approve, reject (with reason), suspend, reactivate (`FR-GYM-03`).
  - Manager gym details, branding (primary/secondary colors, contrast check, logo), public profile (`description`, `services`, `photos`) (`FR-GYM-04..06`).
  - Branch CRUD + opening hours; enforce package branch limit via `PlatformSubscriptionService` (`FR-GYM-07`, `FR-GYM-08`).
  - Guest join inquiries + Manager/Receptionist inquiry status (`contacted`, `closed`) (`FR-GYM-09`, `FR-GYM-10`).
  - Gym timezone helper (`FR-GYM-11`) & Manager policies/FAQs CRUD for RAG (`FR-GYM-12`).
- **Exported Service (`GymService`):** `getGymById`, `getBranchById`, `isGymAndBranchActive`, `getGymTimezone`, `getPublishedKnowledgeContent`.

**Phase 2 Verification:**
- Unit tests for auth token rotation, gym code generation, and role switching.
- Integration/E2E tests proving Gym A manager cannot access Gym B branches/inquiries (`NFR-03`).

---

### Phase 3: Platform Subscription & Payments (`platform-subscription` & `payment`)
**Goal:** Monetize the platform via gym packages/limits and handle Chapa + cash payments with receipts and voids.

#### Module 3: Platform Subscription (`src/modules/platform-subscription`)
- **Prisma Models:** `PlatformPackage` (`name`, `priceEtb`, `billingPeriod`, `maxBranches`, `maxMembers`, `maxTrainers`, `includedAiFeatures`, `monthlyAiLimit`, `isActive`), `GymSubscription` (`gymId`, `packageId`, `status`, `startDate`, `endDate`).
- **Must Requirements (`FR-PKG-01..06, 08..10`):**
  - Admin CRUD for platform packages + guest active package listing filtered by branch count (`FR-PKG-01..03`).
  - Admin subscription management (list, update status/dates) (`FR-PKG-04`, `FR-PKG-05`).
  - Owner view current subscription & request package change (`FR-PKG-06`).
  - Limit enforcement exported methods: `assertCanAddBranch`, `assertCanAddMember`, `assertCanAddTrainer` (`FR-PKG-09`, `BR-PKG-01`).
  - Activate/renew subscription on confirmed payment event (`FR-PKG-10`).
  - Expiring subscription alerts (`FR-PKG-08`).
- **Should Requirements:** `FR-PKG-11` (AI feature flags & monthly AI request quota per package).

#### Module 5: Payment (`src/modules/payment`)
- **Prisma Models:** `Payment` (`gymId`, `userId`, `membershipId` / `subscriptionId`, `type`, `method` [`CHAPA` | `CASH`], `amountEtb`, `status`, `idempotencyKey`, `chapaTxRef`, `receiptNumber`, `voidedAt`, `voidReason`, `voidedBy`), `GymReceiptCounter`.
- **Must Requirements (`FR-PAY-01..08`):**
  - Membership payment: Member initiates Chapa online payment; Receptionist records cash payment. Enforce `Idempotency-Key` (`FR-PAY-01`).
  - Verify amount & purpose, verify Chapa webhook/callback server-side before marking paid (`FR-PAY-02`).
  - Generate unique per-gym receipt number (`FR-PAY-03`).
  - Manager payment void with reason (keeps original record, notifies Owner, triggers membership state recalculation) (`FR-PAY-04`, `BR-PAY-01`).
  - List/view payments & receipts (`FR-PAY-05`).
  - Emit `payment.confirmed` / call `MembershipService` & `PlatformSubscriptionService` to activate (`FR-PAY-06`, `FR-PAY-07`).
  - Platform package Chapa payment for Owners + Admin view of all platform payments (`FR-PAY-07`, `FR-PAY-08`).

**Phase 3 Verification:**
- Unit tests for idempotency, ETB string formatting (`NFR-05`), receipt sequence uniqueness, and package limit enforcement.
- Chapa provider interface mocked in tests for webhook verification and void flows.

---

### Phase 4: Notifications & Public Directory (`notification` & `directory`)
**Goal:** Deliver reliable multi-channel notifications and provide fast, cached public gym/trainer discovery.

#### Module 12: Notification (`src/modules/notification`)
- **Prisma Models:** `Notification` (in-app history, `readAt`), `NotificationPreference` (`emailEnabled`, `telegramEnabled`), `TelegramLink` (`userId`, `chatId`), `NotificationLog` (`channel`, `status`, `dedupeKey`, `attempts`, `lastError`).
- **Must Requirements (`FR-NOT-01..10`):**
  - Daily BullMQ cron job for membership expiry reminders at 3, 2, 1 days before expiry (`FR-NOT-01`), strictly deduplicated per user + membership + expiry + daysLeft + channel (`FR-NOT-02`, `BR-NOT-01`).
  - Multi-channel delivery (In-app Socket.IO, Email with gym colors/logo, Telegram Bot API) with independent per-channel retries and exponential backoff (`FR-NOT-03`, `FR-NOT-04`).
  - Telegram link code generation (10-min TTL in Redis), `/start <code>` webhook/polling handler, unlink (`FR-NOT-05`, `FR-NOT-09`).
  - Event listeners for gym approval/rejection/suspension, subscription changes, payments, payment voids (`FR-NOT-06`).
  - Notification logs, user channel preferences, in-app notification history + real-time push + mark-as-read (`FR-NOT-07`, `FR-NOT-08`, `FR-NOT-10`).
- **Should Requirements:** `FR-NOT-11..14` (Appointment reminders/updates, unread chat notifications, trainer follow-up reminders, AI plan-change review alerts).

#### Module 14: Directory (`src/modules/directory`)
- **Must Requirements (`FR-DIR-01..07`):**
  - Public search for **active gyms only** (`FR-DIR-07`) by name, city, area, distance (Haversine/PostGIS fallback to city), equipment/muscle group (via `EquipmentService`), price range, all-branch plans, and open-now status (`FR-DIR-01..03`).
  - Sort by distance, price, or name; paginate up to 50 results (`FR-DIR-04`).
  - Public gym profile with branches, equipment, and prices (`FR-DIR-05`).
  - Available cities & filter facets endpoint (`FR-DIR-06`).
  - Redis short-lived caching (`NFR-16`) invalidated on gym/branch/equipment updates.
- **Should Requirements:** `FR-DIR-08` (Published trainer search & profile), `FR-DIR-09` (Service filter).
- **Could Requirements:** `FR-DIR-10` (Side-by-side comparison of 2–3 gyms).

**Phase 4 Verification:**
- Unit tests for notification deduplication (`BR-NOT-01`), retry behavior, and open-now timezone calculation.
- Directory search tests verifying inactive/unapproved gyms and unpublished trainers are excluded.

---

### Phase 5: Analytics & Reporting (`reporting`)
**Goal:** Provide dashboards, business reports, and reusable internal calculation functions for the AI Business Assistant.

#### Module 13: Reporting (`src/modules/reporting`)
- **Must Requirements (`FR-RPT-01..10`):**
  - Summary dashboards: Owner/Manager (gym-wide), Receptionist (own branch today), Member (membership status/days left, visits this month, next appointment, next session, latest measurements, unread count), Admin (platform gyms, subscriptions, package revenue, growth) (`FR-RPT-01`, `FR-RPT-07`, `FR-RPT-10`).
  - Monthly new, active, and expired member counts (`FR-RPT-02`).
  - Revenue by day, week, month, and branch (`FR-RPT-03`).
  - Attendance peaks by weekday and hour counting unique daily visitors (`FR-RPT-04`).
  - Age and gender distribution of active members (`FR-RPT-05`).
  - Trainer count & assigned members per trainer (`FR-RPT-06`).
  - Branch & date-range filtering on all reports (`FR-RPT-08`), cached in Redis (`NFR-16`).
  - **Exported internal service (`ReportingService`):** Expose every calculation as a pure/typed method so the AI Business Assistant (`FR-AI-11`) fetches exact figures without recalculating (`FR-RPT-09`, `BR-AI-01`).
- **Should Requirements:** `FR-RPT-11` (Workout completion & measurement changes), `FR-RPT-12` (Follow-up needed list: inactive 14+ days, expiring in 7 days, 3+ missed sessions).

**Phase 5 Verification:**
- Unit tests for all aggregation calculations (revenue, unique visitors, demographics) with timezone boundaries (`FR-GYM-11`, `NFR-06`).
- Tenant isolation tests ensuring Owner/Manager reports never leak cross-gym metrics.

---

## 4. Cross-Team Coordination & Review Checklist

- **OpenAPI Sync:** Publish each module's Swagger DTOs & endpoints **before** or alongside implementation so **Person 1 & Person 2** can generate frontend clients (`FR-WEB-04`).
- **Exported Service Contracts:** Coordinate early with:
  - **Person 4** on `AccountService`, `GymService`, `PlatformSubscriptionService` (member/trainer limits), `PaymentService` (membership activation), `NotificationService` (appointment/chat/AI alerts), and `ReportingService` (AI Business Assistant).
  - **Person 5** on `EquipmentService` (consumed by `Directory`) and `AuditService` (receiving audit events from `account`, `gym`, `platform-subscription`, `payment`).
- **Daily Backup Job (`NFR-15`):** Include a scheduled VPS/cron or BullMQ backup script retaining the last 2 daily PostgreSQL dumps outside the database container.
