FROM node:22-bookworm-slim AS build

WORKDIR /workspace

ARG VITE_API_BASE_URL=http://localhost:3000
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY api/package.json api/package.json
COPY frontend/package.json frontend/package.json
RUN npm ci

COPY . .
RUN DATABASE_URL=postgresql://postgres:password@localhost:5432/kenpath_assignment npm run db:generate --workspace=@org/api
RUN npx nx run-many -t build --projects=@org/api,frontend

FROM node:22-bookworm-slim AS api

WORKDIR /workspace
ENV NODE_ENV=production

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

COPY --from=build /workspace/package.json ./package.json
COPY --from=build /workspace/package-lock.json ./package-lock.json
COPY --from=build /workspace/api/package.json ./api/package.json
COPY --from=build /workspace/frontend/package.json ./frontend/package.json
COPY --from=build /workspace/api/dist ./api/dist
COPY --from=build /workspace/api/prisma ./api/prisma
COPY --from=build /workspace/api/src/generated/prisma ./api/src/generated/prisma
COPY --from=build /workspace/api/prisma.config.ts ./api/prisma.config.ts
COPY --from=build /workspace/node_modules ./node_modules

EXPOSE 3000

CMD ["sh", "-c", "npm run db:deploy --workspace=@org/api && node api/dist/main.js"]

FROM nginx:1.27-alpine AS frontend

COPY --from=build /workspace/frontend/dist /usr/share/nginx/html

EXPOSE 80
