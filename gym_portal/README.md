# Gym Portal

Frontend for the gym platform: **Next.js · React · TypeScript · Tailwind**.

```bash
npm install
npm run dev        # http://localhost:3000
```

## Structure

```
src/
├── app/        pages (URLs)
├── features/   business logic
├── shared/     reusable tools
├── messages/   en.json, am.json
└── proxy.ts    runs before every page
```

```
app  ──►  features  ──►  shared        (import only in this direction)
```

## app/ – pages

```
app/[locale]/              /en  or  /am
├── (public)/              /gyms, /trainers/1
├── (auth)/                /login, /register
└── (app)/                 logged-in users
    ├── owner/             /owner/members, /owner/payments …
    ├── trainer/           /trainer/clients, /trainer/workout-plans …
    └── member/            /member/my-plans, /member/chat …
```

`( )` folders group pages but are **not** in the URL → `(auth)/login` = `/login`

## features/ – one folder per business area

```
features/members/
├── api/           calls the backend
├── components/    UI for this feature
├── hooks/
├── schemas/       validation (Zod)
└── index.ts       exports for the rest of the app
```

```tsx
// a page just uses a feature
import { MembersTable } from '@/features/members';
```

## shared/ – generic tools (no gym logic)

```
shared/
├── ui/       buttons, inputs, tables
├── layout/   sidebar frame
├── lib/      api-client, rbac (roles)
└── i18n/     language setup
```

## Rules

- Pages stay small; logic goes in `features/`
- Import features only through `index.ts`
- Text goes in both `en.json` and `am.json`
- File names: `kebab-case`
- `.gitkeep` keeps empty folders in Git; delete it when you add code
