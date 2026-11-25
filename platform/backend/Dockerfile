
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY platform/backend/package.json platform/backend/package-lock.json ./
RUN npm ci

COPY platform/backend/ ./
RUN npm run build


FROM node:22-bookworm-slim AS runtime

WORKDIR /app

ENV NODE_ENV=production

COPY platform/backend/package.json platform/backend/package-lock.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist
COPY platform/database/migrations/ /database/migrations/

# Prepare writable storage for the runtime user
RUN mkdir -p /app/storage/studyquest/users \
    && chown node:node /app/storage/studyquest/users

USER node

EXPOSE 4000

CMD ["node", "dist/server.js"]
