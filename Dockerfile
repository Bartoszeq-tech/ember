# syntax=docker/dockerfile:1
# One Dockerfile, two images: `--target api` and `--target admin`.

FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm \
    PATH=/pnpm:$PATH \
    COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
    NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

# ---------- build everything ----------
FROM base AS build
# Download dependencies from the lockfile alone, so this layer is cached until the lockfile changes
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm fetch --frozen-lockfile
COPY . .
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --offline

ARG APP_COMMIT=""
# The admin proxies to the API over the compose network; the browser never sees this URL.
# "ember-api" is a network alias (see deploy/docker-compose.yml): a bare "api" clashes with
# other stacks on shared Docker networks such as Dokploy's
ENV NEXT_PUBLIC_API_URL=http://ember-api:4000 \
    NEXT_OUTPUT=standalone \
    APP_COMMIT=$APP_COMMIT
RUN pnpm build

# ---------- API: production dependencies only ----------
FROM build AS api-prune
RUN rm -rf node_modules apps/*/node_modules packages/*/node_modules
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile --prod --filter "@ember/api..."

FROM node:22-bookworm-slim AS api
ARG APP_COMMIT=""
ENV NODE_ENV=production APP_COMMIT=$APP_COMMIT
WORKDIR /app
# Keeps the monorepo layout: the API reads the root package.json for its version
COPY --from=api-prune /app/package.json ./
COPY --from=api-prune /app/node_modules ./node_modules
COPY --from=api-prune /app/packages ./packages
COPY --from=api-prune /app/apps/api/package.json ./apps/api/
COPY --from=api-prune /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=api-prune /app/apps/api/dist ./apps/api/dist
WORKDIR /app/apps/api
RUN mkdir -p storage && chown node:node storage
USER node
EXPOSE 4000
# Seeds the first admin (once, when no users exist), then starts the server
CMD ["sh", "-c", "node dist/scripts/seed-admin.js && exec node dist/index.js"]

# ---------- Admin (Next.js standalone) ----------
FROM node:22-bookworm-slim AS admin
ARG APP_COMMIT=""
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    APP_COMMIT=$APP_COMMIT
WORKDIR /app
COPY --from=build --chown=node:node /app/apps/admin/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/admin/.next/static ./apps/admin/.next/static
COPY --from=build --chown=node:node /app/apps/admin/public ./apps/admin/public
USER node
EXPOSE 3000
CMD ["node", "apps/admin/server.js"]
