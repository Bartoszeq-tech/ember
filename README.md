# AnyMatch

Universal tournament platform that just works.

## Setup

```bash
cp .env.example .env
pnpm install
pnpm docker:up      # Mongo (single-node replica set) + Redis via docker compose
pnpm dev            # API :4000 + admin :3000
```

- Admin: http://localhost:3000
- API health: http://localhost:4000/health
- tRPC: http://localhost:4000/trpc
- Mongo: `localhost:27017` (replica set `rs0`, transactions supported)
- Redis: `localhost:6379`

Stop infra with `pnpm docker:down`.

## TODO

- i18n
- Admin users
- Admin roles
- Instance settings
- Overview
- Tournaments
- - Game selection
- - Brackets
- - Modules
- - Themes / Overlays
- Account
- - Password Reset
- - Enable/Disable 2FA
- - Add/Remove passkey
