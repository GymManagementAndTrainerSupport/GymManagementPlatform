# Gym Services (Monolith Backend)

NestJS monolithic backend service featuring a clean modular architecture, multi-tenant PostgreSQL with Row-Level Security (RLS), and Prisma ORM.

## Architecture

The backend is built as a **Modular Monolith**, providing high cohesion within domain modules while operating as a unified deployable service:

- `src/main.ts`: Application bootstrap on port 3001 (configurable via `PORT`).
- `src/app.module.ts`: Root module wiring up domain modules and core infrastructure modules.
- `prisma/schema.prisma`: Prisma schema defining PostgreSQL models (`Gym`, `Branch`, `User`, `Membership`).
- `src/modules/identity`: Auth, credentials, and user management.
- `src/modules/tenant`: Gyms, branches, and tenant settings.
- `src/modules/membership`: Members, plans, and assignments.
- `src/modules/database`: Prisma ORM client with PostgreSQL Row-Level Security (`withTenantRls`).
- `src/modules/auth`, `tenancy`, `common`, `config`, `contracts`, `logging`, `messaging`, `validation`: Shared modular capabilities.

## Setup & Running

```bash
# Install dependencies
pnpm install

# Start local infrastructure (PostgreSQL, Redis, RabbitMQ)
docker-compose up -d

# Generate Prisma Client
pnpm run prisma:generate

# Build monolith
pnpm run build

# Start in development mode
pnpm run start:dev

# Run tests
pnpm test
```
