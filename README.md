# Ember

Boards, lists and cards that keep your team's work moving.

This repository is the Ember boilerplate: auth, users, roles & permissions, invitations, an activity log,
uploads and instance settings are in place. The task-management features (boards, lists, cards) come next.

## Stack

- `apps/api`: Fastify + tRPC + better-auth, MongoDB via Mongoose
- `apps/admin`: Next.js 15 (App Router), Tailwind v4, shadcn/ui on Base UI
- `packages/contracts`: shared zod schemas and constants (`@ember/contracts`)
- `packages/db`: Mongoose models and connection helpers (`@ember/db`)
- `packages/i18n`: locales and messages (`@ember/i18n`)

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

On first start the API seeds an administrator from `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_USERNAME` and prints the
generated password to the console.

Stop infra with `pnpm docker:down`.

### Building

The apps import the shared packages from their compiled `dist/`, so the packages must build first. Turbo does that
for you: every `build`, `dev`, `lint` and `test` waits for the packages it depends on
(`i18n` → `contracts` → `db` → `api` → `admin`).

```bash
pnpm build          # everything
pnpm build:admin    # the admin app and the packages it needs
pnpm build:api      # the API and the packages it needs
```

Always go through these (or `turbo`) rather than `pnpm --filter <app> build` or `next build` in an app folder,
which skip the packages and fail, or worse, build against a stale `dist/`. When deploying one app, run its
`build:*` script from the repository root.

## Deploying

Every push to `master` builds `ghcr.io/bartoszeq-tech/ember-api` and `-admin` images (`.github/workflows/docker.yml`).
The server runs `deploy/docker-compose.yml`: Mongo, Redis, API and admin. Only the admin is exposed, on port 3000
(`EMBER_PORT`), and it proxies the API. HTTPS is up to you: point your reverse proxy (Caddy, nginx, Traefik, …) at it.

No checkout needed, just two files from `deploy/`:

```bash
mkdir ember && cd ember
curl -fsSLO https://raw.githubusercontent.com/Bartoszeq-tech/ember/master/deploy/docker-compose.yml
curl -fsSL https://raw.githubusercontent.com/Bartoszeq-tech/ember/master/deploy/.env.example -o .env
# edit .env: set PUBLIC_URL, BETTER_AUTH_SECRET (openssl rand -hex 32), DEFAULT_ADMIN_EMAIL
docker compose up -d
docker compose logs api | grep -A4 "admin account"   # first admin's password
```

Update with `docker compose pull && docker compose up -d`. To roll back, set `EMBER_TAG=sha-<commit>` in `.env`
and run `docker compose up -d`. To build the images yourself, run `docker build --target api` (or `admin`) from the
repository root.

## Adding a feature module

1. Contracts: add input schemas in `packages/contracts/src/<module>.ts` and export them from `index.ts`.
2. Model: add a Mongoose model in `packages/db/src/models/` and export it from `index.ts`.
3. API: create `apps/api/src/modules/<module>/` with `*.permissions.ts` (`registerPermissionGroup`),
   `*.service.ts` and `*.router.ts`, then mount the router in `apps/api/src/router.ts`.
   Record changes with `audit(...)` after adding the action to `packages/contracts/src/audit.ts`.
4. Admin: add a feature folder in `apps/admin/src/features/<module>/`, pages under `src/app/(dashboard)/`,
   and a nav entry in `src/config/navigation.ts`.
5. Image uploads: add a purpose to `UPLOAD_PURPOSES` in `packages/contracts/src/uploads.ts` and register its
   authorize handler with `registerUploadPurpose` in the API.

## Adding a card feature

Card features (description, due date, checklist, …) are plugins. The API, storage and live updates are generic:
a feature is stored on the card under its key and saved through `cards.setFeature`, so adding one takes two files.

1. Define it in `packages/contracts/src/card-features/<feature>.ts` with `defineCardFeature({ schema, face })`
   and list it in `CARD_FEATURES` in `card-features/index.ts`. `schema` (zod) validates every save, on the
   server and in the client's types. `face` is optional: it picks what the card's front shows, and runs on the
   server so the board never loads every card's full data.
2. Give it a UI in `apps/admin/src/features/boards/card-features/<feature>.tsx` with
   `defineCardFeatureUI({ label, icon, description, keywords, Section, Face })` and add it to `registry.ts`. The type-checker fails
   until every feature in `CARD_FEATURES` has an entry there.

`Section` is the feature's part of the card window. It gets `value` (null while the feature is being added),
`save(value)`, `remove()`, `discard()`, `canEdit` and `card` (`id`, `listId` and `done`). Every card is open or
done; features read that status rather than keeping their own (the due date's colour follows it). The window
puts the section in its own panel with the icon, label, optional `Actions` buttons and a remove button, and
offers the feature in the searchable "Add" menu (matched on label, `description` and `keywords`). Saving shows
the change immediately and syncs live to everyone viewing the board.

Short values set `property: true` and become a row of the window's compact "Details" panel instead of a section
(labels, assignees, due date, custom fields). `useAlwaysShown` shows a feature on every card before it has a
value, and `useAddAction` replaces what picking it from "Add" does (custom fields use both).

`Face` renders the card-front badge (`FaceBadge` gives it the standard look); `faceSlot` puts it above the
title (`"top"`, like labels), in the badge row (default) or at the row's end (`"end"`, like avatars).
`description.tsx` is the simplest example to copy.

**Board-wide settings.** A feature can define `settings: { schema, default }`, configuration shared by all of a
board's cards (the board's labels, its custom fields). It's stored on the board, returned by `boards.byId` and
saved with `boards.setFeatureSettings`. Read it in the UI with `useFeatureSettings(key)`. Give the UI a
`Settings` component and it appears as a tab of the board's "Labels & fields" window.

**Server side effects.** Most features need no server code. When saving has side effects, add an `afterSave`
hook in `apps/api/src/modules/boards/content.hooks.ts`; the description uses one to keep its uploaded images
(`card.image`) attached while the text uses them, and they are deleted with the card.

Each save replaces that one feature's data, so two people editing different features never clash. Data a
feature no longer accepts (after a schema change or removal) is dropped when read; a `z.preprocess` in the schema
can upgrade old shapes instead (see the checklist). Features that need their own collection (comments,
attachments) can add a model and procedures next to this system.

## Theme

Colors live in `apps/admin/src/app/globals.css` (orange primary on warm neutrals, light and dark). Email templates
mirror them as hex in `apps/api/src/core/email/theme.ts`. Headings use Bricolage Grotesque, body text Inter.

## Roadmap

- More card features: attachments, comments, activity per card
- Saved filters, and grouping in the table view
- Trello import as a feature
