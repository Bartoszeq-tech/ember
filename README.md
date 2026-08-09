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

## Scripts

```bash
pnpm lint   # typecheck all packages
pnpm test   # unit tests (Vitest)
pnpm build  # build all packages
```

CI runs lint → test → build on pushes and pull requests (see `.github/workflows/ci.yml`).
