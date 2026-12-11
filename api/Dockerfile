# syntax=docker/dockerfile:1

FROM node:26.14.0-alpine3.25 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY nest-cli.json tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:26.14.0-alpine3.25 AS runner
WORKDIR /app
ENV NODE_ENV=production

RUN apk upgrade --no-cache \
  && apk add --no-cache postgresql17-client wget \
  && addgroup -g 1001 -S nodejs \
  && adduser -S kongoimmo -u 1001 -G nodejs

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY migrations ./migrations
COPY scripts ./scripts
# scripts/migrate.ts importe ../src/database/pool-config (exécuté via tsx, désormais en dépendance prod)
COPY src/database/pool-config.ts ./src/database/pool-config.ts
# OpenAPI served by Nest at /api/docs (path relative to dist/)
COPY docs ./docs

# uploads + backups : à monter en volumes persistants (sinon perdus à chaque redéploiement)
RUN mkdir -p /app/backups /app/uploads && chown -R kongoimmo:nodejs /app

USER kongoimmo
EXPOSE 4000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:4000/health || exit 1

CMD ["node", "dist/main.js"]
