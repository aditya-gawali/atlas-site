# syntax=docker/dockerfile:1
# Three stages: install, build, run. Only the last one ends up in the image you ship.

FROM node:24-bookworm-slim AS deps
WORKDIR /app
# Build tools, needed only if better-sqlite3 has to compile.
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
# Copy manifests first so this layer is cached until dependencies change.
COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

FROM deps AS build
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# No API key here. The build imports lib/db.ts, so give it an in-memory database.
RUN DB_PATH=:memory: npm run build

FROM node:24-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 DB_PATH=/data/knowledge.db NEXT_TELEMETRY_DISABLED=1
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
RUN mkdir -p /data && chown node:node /data
# Never run the app as root.
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
