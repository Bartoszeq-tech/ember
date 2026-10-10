# AnyMatch

Universal tournament platform that just works.

## Setup

```bash
cp .env.example .env
pnpm install
pnpm docker:up      # Mongo + Redis via docker compose
pnpm dev            # API :4000 + admin :3000
```

- Admin: http://localhost:3000
- API health: http://localhost:4000/health
- tRPC: http://localhost:4000/trpc
- Mongo: `localhost:27017`
- Redis: `localhost:6379`

Stop infra with `pnpm docker:down`.

Password reset emails aren't sent yet: the reset link is printed to the API console (see `apps/api/src/auth/email.ts`).

## Admin app structure

```
apps/admin/src/
  app/                  Routes only: thin pages that compose feature components
    auth/               Login, forgot password, reset password (redirects away when signed in)
    (dashboard)/        Signed-in area: sidebar + header layout
      tournaments/[slug]/  Tournament pages (the sidebar shows tournament options here)
  components/
    ui/                 shadcn/ui primitives (`pnpm exec shadcn add …`), restyled for the theme: re-adding one overwrites those tweaks
    layout/             App shell: sidebar, user menu, tournament switcher, header, page header
    shared/             Small reusable pieces (form input, error alert, avatar, logo)
    providers/          Theme, tRPC/React Query, tooltip and toast providers
  features/<name>/      Feature-specific components, hooks and zod schemas (auth, tournaments, access)
  config/               Site name and navigation (add sidebar items in `navigation.ts`)
  lib/                  Auth client/session helpers, env, utils
  trpc/                 tRPC client, provider, error helpers, router input/output types
```

## Scripts

```bash
pnpm lint   # typecheck all packages
pnpm test   # unit tests (Vitest)
pnpm build  # build all packages
```

CI runs lint → test → build on pushes and pull requests (see `.github/workflows/ci.yml`).
