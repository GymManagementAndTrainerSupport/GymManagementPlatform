# Gym Portal (Frontend)

The web app for gym owners, trainers and members.
Built with **Next.js + React + TypeScript + Tailwind CSS**.
It talks to the backend in `../gym_services` (NestJS).

## Run it

```bash
npm install
npm run dev          # http://localhost:3000  (redirects to /en)
```

Other commands: `npm run lint` · `npm run type-check` · `npm test` · `npm run build`

---

## Folder organisation

```
src/
├── app/         WHERE  – the pages (screens and URLs)
├── features/    WHAT   – the gym business logic
├── shared/      HOW    – generic tools used everywhere
├── messages/    translations (en.json, am.json)
├── __tests__/   tests (Vitest)
└── proxy.ts     runs before every page (language, later login/role checks)
```

Also in `app/`: `favicon.ico` (browser tab icon) and `globals.css` (Tailwind + theme colours).

> Empty folders contain a `.gitkeep` file so Git keeps them. Delete it once you add real code.

### The one rule

```
app  ──uses──►  features  ──uses──►  shared
```

Imports only go **down**. `shared/` never imports from `features/` or `app/`.

---

### 1. `app/` – pages only

```
app/[locale]/                 en or am  →  /en/... , /am/...
├── (public)/                 anyone     →  /, /gyms, /trainers/[id]
├── (auth)/                   login      →  /login, /register, /forgot-password
└── (app)/                    logged in
    ├── owner/                owners & managers  →  /owner/members, /owner/payments ...
    ├── trainer/              trainers           →  /trainer/clients, /trainer/workout-plans ...
    └── member/               members            →  /member/my-plans, /member/chat ...
```

- **`[locale]`** puts the language in the URL, so every page works in English and Amharic.
- **Folders in `( )` are NOT part of the URL.** They only group pages that share a layout.
  `app/[locale]/(auth)/login/page.tsx` opens at `/en/login`, not `/en/auth/login`.
- **Each role folder** has its own `layout.tsx` (its sidebar menu) and only the screens that role needs.
- **Pages stay small.** A page only picks which feature components to show, for example:

```tsx
// app/[locale]/(app)/owner/members/page.tsx
import { MembersTable, getMembers } from '@/features/members';

export default async function Page() {
  return <MembersTable members={await getMembers()} />;
}
```

### 2. `features/` – one folder per business area

Feature names match the backend modules in `gym_services/src/modules`.

```
features/
├── auth  members  membership-plans  payments  attendance
├── staff  trainers  appointments  workout-plans  diet-plans
├── workout-logs  progress  conversations  notifications
├── analytics  discovery  gym-settings  knowledge-base
└── ai/  business-assistant  member-chatbot  progress-insights
```

Every feature has the same inside:

```
features/members/
├── api/          functions that call the backend (use shared/lib/api-client)
├── components/   UI for this feature (MembersTable, MemberForm)
├── hooks/        client-side logic
├── schemas/      Zod validation
└── index.ts      the "front door": export only what others may use
```

- Import a feature **only through its `index.ts`**:
  `import { MembersTable } from '@/features/members'` ✅
  `import { MembersTable } from '@/features/members/components/members-table'` ❌
- **One feature can serve many roles.** Example: `workout-plans` gives the trainer page an
  editor and the member page a read-only viewer. The logic is written once.
- **AI features only call our backend**, never an AI provider directly, so keys and data stay safe.

### 3. `shared/` – the toolbox

Nothing here knows about members, payments or workouts.

| Folder    | What goes in it                                    |
| --------- | -------------------------------------------------- |
| `ui/`     | Buttons, inputs, dialogs, tables, cards            |
| `layout/` | App frame: `AppShell` (sidebar + content)          |
| `lib/`    | `api-client.ts` (backend calls), `rbac.ts` (roles) |
| `i18n/`   | Language setup and `getDictionary()`               |
| `hooks/`  | Generic hooks (e.g. `useDebounce`)                 |
| `utils/`  | Small helpers (e.g. `formatCurrency`)              |

---

## How do I…?

**Add a page** → create `page.tsx` in the right role folder, e.g.
`app/[locale]/(app)/owner/branches/page.tsx`, then add it to that role's menu in `layout.tsx`.

**Build a feature** → work inside `features/<name>/`, export what pages need from `index.ts`,
then use it from the page.

**Add a reusable component** → put it in `shared/ui/` only if it has no gym logic.
Otherwise it belongs in a feature.

**Add text** → add the key to both `messages/en.json` and `messages/am.json`.

## Naming

- Files and folders: `kebab-case` (`members-table.tsx`, `membership-plans/`)
- Components: `PascalCase` (`MembersTable`)
- Import with the `@/` alias (`@/features/...`, `@/shared/...`)
