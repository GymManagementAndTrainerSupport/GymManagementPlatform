# Gym Management & Trainer Support Platform

Monorepo containing the frontend web portal and the distributed microservices backend.

## Architecture & Layout

```plaintext
GymManagementPlatform/
├── gym_portal/           # Frontend: Next.js (App Router, React 19, Tailwind CSS)
└── gym_services/         # Backend: NestJS microservices platform
    ├── apps/
    │   ├── gateway/      # REST API Gateway, OpenAPI/Scalar, JWT verification
    │   ├── identity/     # Auth, users, credentials, OTP, JWKS
    │   ├── tenant/       # Gyms, branches, theme, GymApproved event
    │   └── membership/   # Members, assignments, status logic
    ├── libs/             # 9 modular shared libraries
    │   ├── common/       # Pure TypeScript Result, AppError, pagination
    │   ├── contracts/    # Pure Zod event schemas & DTOs
    │   ├── config/       # Zod-validated environment configurations
    │   ├── logging/      # Pino logger with correlation IDs
    │   ├── validation/   # Zod validation pipes
    │   ├── database/     # Drizzle ORM client & PostgreSQL RLS transaction runner
    │   ├── tenancy/      # TenantContext propagation (app.gym_id)
    │   ├── messaging/    # RabbitMQ outbox & inbox
    │   └── auth/         # JWT/JWKS guards, @Roles, @CurrentUser
    ├── proto/            # gRPC service contracts
    ├── docker/           # PostgreSQL multi-db init script & RabbitMQ
    └── docker-compose.yml# Local infra (PostgreSQL, RabbitMQ, Redis)
```

## Getting Started

### 1. Infrastructure Setup
Start PostgreSQL, RabbitMQ, and Redis:
```bash
cd gym_services
docker-compose up -d
```

### 2. Backend Services (`gym_services`)
```bash
cd gym_services
pnpm install

# Build all microservices
pnpm run build:all

# Run individual services in watch mode:
pnpm run start:gateway
pnpm run start:identity
pnpm run start:tenant
pnpm run start:membership
```

### 3. Frontend Web Portal (`gym_portal`)
```bash
cd gym_portal
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the portal.
