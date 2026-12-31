# ============================================================================
# Puro Production API — Portable Multi-Stage Dockerfile
# Berjalan mulus di Render Free, Koyeb, Railway, maupun VPS pribadi (Docker).
# Build context: root monorepo (.)
# ============================================================================
FROM node:20-slim AS base
RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Copy workspace manifests
COPY package.json package-lock.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY packages/ui-softy/package.json ./packages/ui-softy/
COPY apps/api/package.json ./apps/api/

# Install only dependencies needed for shared + api
RUN npm install --no-audit --no-fund --legacy-peer-deps --workspace=@puro/shared --workspace=@puro/api

# Copy source code
COPY packages/shared ./packages/shared
COPY apps/api ./apps/api

# Generate Prisma Client & compile TypeScript
RUN npx prisma generate --schema=apps/api/prisma/schema.prisma
RUN npm run build --workspace=@puro/api

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4000
EXPOSE 4000

# Sinkronkan skema PostgreSQL + PostGIS (aman, tanpa hapus data) lalu start API
CMD ["sh", "-c", "npx prisma db push --schema=apps/api/prisma/schema.prisma --skip-generate && node apps/api/dist/index.js"]
