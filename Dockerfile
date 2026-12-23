# Stage 1: Build Vite + React + TypeScript app
FROM node:22-alpine AS builder
WORKDIR /app
ARG LUMADRAW_GIT_REV=""
ENV LUMADRAW_GIT_REV=${LUMADRAW_GIT_REV}

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve static assets with Nginx
FROM nginx:1.27-alpine
ARG LUMADRAW_GIT_REV=""
LABEL org.opencontainers.image.title="LumaDraw" \
      org.opencontainers.image.description="Golf & Ballroom Lucky Draw Platform" \
      org.opencontainers.image.source="https://github.com/ibnu-anjang/LumaDraw" \
      org.opencontainers.image.revision="${LUMADRAW_GIT_REV}"

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
