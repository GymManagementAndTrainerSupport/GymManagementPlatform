# Gym Management & Trainer Support Platform

Monorepo containing the frontend web portal and the monolithic backend service.

## Architecture & Layout

```plaintext
GymManagementPlatform/
├── gym_portal/           # Frontend: Next.js (App Router, React 19, Tailwind CSS)
└── gym_services/         # Backend: NestJS Monolith Service (Modular Monolith)
    ├── prisma/
    │   └── schema.prisma # Prisma ORM data models (PostgreSQL multi-tenant)
    ├── src/
    │   ├── main.ts       # Application entry point & bootstrap (Port 3001)
    │   ├── app.module.ts # Root module importing domains & core shared modules
    │   ├── app.controller.ts
    │   ├── app.service.ts
    │   └── modules/      # Modular domains and core shared capabilities
    │       ├── identity/ # Authentication, credentials, users, tokens
    │       ├── tenant/   # Gyms, branches, theme, multi-tenancy
    │       ├── membership/ # Members, subscriptions, assignments
    │       ├── auth/     # JWT guards, @Roles, @CurrentUser
    │       ├── database/ # Prisma ORM Client & PostgreSQL RLS transaction runner
    │       ├── tenancy/  # TenantContext propagation (app.gym_id)
    │       ├── common/   # Result, AppError, shared utilities
    │       ├── contracts/# Pure Zod schemas & DTOs
    │       ├── config/   # Zod-validated environment configurations
    │       ├── logging/  # Pino logger with correlation IDs
    │       ├── messaging/# Event bus & background jobs
    │       └── validation/# Zod validation pipes
    ├── docker/           # PostgreSQL initialization scripts & config
    └── docker-compose.yml# Local infra (PostgreSQL, RabbitMQ, Redis)
```

## Getting Started

### 1. Infrastructure Setup
Start PostgreSQL, RabbitMQ, and Redis:
```bash
cd gym_services
docker-compose up -d
```

### 2. Backend Monolith Service (`gym_services`)
```bash
cd gym_services
pnpm install

# Generate Prisma Client & Build backend service
pnpm run prisma:generate
pnpm run build

# Run monolith in watch mode:
pnpm run start:dev

# Run tests:
pnpm test
```

### 3. Frontend Web Portal (`gym_portal`)
```bash
cd gym_portal
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the portal.
