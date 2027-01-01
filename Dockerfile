# syntax=docker/dockerfile:1

FROM node:22-alpine AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# Compile native C++17 insight engine using the same Alpine/musl base as runtime
FROM base AS cpp-builder
RUN apk add --no-cache g++
WORKDIR /build
COPY cpp/lifeos_engine.cpp ./
RUN g++ -std=c++17 -O2 lifeos_engine.cpp -o lifeos_engine

# Build Next.js standalone production bundle
FROM base AS builder
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Minimal production runner
FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs \
  && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=cpp-builder --chown=nextjs:nodejs /build/lifeos_engine ./cpp/lifeos_engine
COPY --chown=nextjs:nodejs drizzle/0000_init.sql ./drizzle/0000_init.sql
COPY --chown=nextjs:nodejs scripts/init-db.mjs ./scripts/init-db.mjs

USER nextjs
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["sh", "-c", "node scripts/init-db.mjs && exec node server.js"]
