# syntax=docker/dockerfile:1
# Contexte de build = racine du dépôt (les pages /aide lisent docs/utilisateur/*.md au build).
#   docker build -f web/Dockerfile .
# Fichiers exclus : web/Dockerfile.dockerignore

FROM node:26.14.0-alpine3.25 AS deps
WORKDIR /app/web
COPY web/package*.json ./
RUN npm ci

FROM node:26.14.0-alpine3.25 AS builder
WORKDIR /app/web
COPY --from=deps /app/web/node_modules ./node_modules
COPY web/ ./
COPY docs/utilisateur /app/docs/utilisateur
ARG NEXT_PUBLIC_API_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:26.14.0-alpine3.25 AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Correctifs OS + retrait de npm/corepack (inutiles à l'exécution : surface d'attaque réduite)
RUN apk upgrade --no-cache \
  && apk add --no-cache wget \
  && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
            /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
  && addgroup -g 1001 -S nodejs \
  && adduser -S nextjs -u 1001 -G nodejs

COPY --from=builder /app/web/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/web/.next/static ./.next/static
# Pages d'aide rendues à la demande : process.cwd()/../docs/utilisateur
COPY --from=builder /app/docs/utilisateur /docs/utilisateur

USER nextjs
EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/ || exit 1

CMD ["node", "server.js"]
