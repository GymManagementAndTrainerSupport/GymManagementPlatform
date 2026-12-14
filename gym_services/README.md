# Gym Services (Monolith Backend)

NestJS modular monolith backend service using Clean Architecture (`core`, `api`, `infrastructure`), multi-tenant PostgreSQL with Row-Level Security (RLS), Redis/BullMQ, Swagger/OpenAPI, and Prisma ORM.

## Architecture

```plaintext
src/
├── core/
│   ├── domain/           # Pure TS rules, Errors, Result, money/time helpers (@app/domain)
│   ├── application/      # Services, use-cases & ports (@app/application)
│   └── contracts/        # All Zod schemas & Swagger DTOs (@app/contracts)
├── api/                  # Controllers, guards, filters, Swagger decorators, modules (@app/api)
├── infrastructure/       # Config, Prisma DB, Redis, Pino, Messaging, Argon2/JWT (@app/infrastructure)
├── app.module.ts
├── app.setup.ts
└── main.ts
```

## Setup & Running

### Docker (Recommended)
```bash
docker compose up -d --build
```
Swagger UI: `http://localhost:3001/docs`

### Local Development
```bash
pnpm install
pnpm run prisma:generate
pnpm run build
pnpm run start:dev
pnpm test
pnpm run test:e2e
```
