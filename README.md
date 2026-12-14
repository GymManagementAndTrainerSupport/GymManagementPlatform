# Gym Management & Trainer Support Platform

Monorepo containing the frontend web portal and the monolithic backend service.

## Architecture & Layout

```plaintext
GymManagementPlatform/
├── gym_portal/           # Frontend: Next.js (App Router, React 19, Tailwind CSS)
└── gym_services/         # Backend: NestJS Monolith Service
    ├── prisma/
    │   └── schema.prisma # Prisma ORM data models (PostgreSQL multi-tenant)
    ├── src/
    │   ├── core/
    │   │   ├── domain/       # Pure TS business rules, Errors, Result, money/time helpers
    │   │   ├── application/  # Use-cases, services & ports (account, gym, membership, events)
    │   │   └── contracts/    # All Zod schemas & Swagger DTOs in one place
    │   ├── api/              # Controllers, NestJS modules, guards, filters, Swagger decorators
    │   ├── infrastructure/   # Config, Prisma DB + RLS, Redis/BullMQ, Pino, Socket.IO, Argon2/JWT
    │   ├── app.module.ts
    │   ├── app.setup.ts      # Versioning (/api/v1), CORS, Swagger (/docs, /openapi.json)
    │   └── main.ts           # Bootstrap (Port 3001)
    ├── docker/               # PostgreSQL initialization scripts & config
    ├── Dockerfile
    └── docker-compose.yml    # Local infra + API (PostgreSQL, Redis, API)
```

## Getting Started

### 1. Run Backend via Docker (`gym_services`)
```bash
cd gym_services
docker compose up -d --build
```
- Swagger UI: [http://localhost:3001/docs](http://localhost:3001/docs)
- OpenAPI JSON: [http://localhost:3001/openapi.json](http://localhost:3001/openapi.json)

### 2. Run Backend Locally (`gym_services`)
```bash
cd gym_services
pnpm install
pnpm run prisma:generate
pnpm run build
pnpm run start:dev
pnpm test
```

### 3. Frontend Web Portal (`gym_portal`)
```bash
cd gym_portal
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the portal.
