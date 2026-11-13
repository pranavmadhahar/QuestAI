
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY platform/frontend/package.json platform/frontend/package-lock.json ./
RUN npm ci

COPY platform/frontend/ ./

# Same-origin API requests
ARG VITE_BACKEND_URL=""
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL

RUN npm run build


FROM nginx:stable-alpine AS runtime

COPY --from=build /app/dist /usr/share/nginx/html
COPY platform/deployment/nginx/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
