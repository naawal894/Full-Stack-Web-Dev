# Stage 1: Build React + Vite storefront
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Serve with Nginx
FROM nginx:1.27-alpine AS production

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY nginx/15-set-backend-url.envsh /docker-entrypoint.d/15-set-backend-url.envsh

RUN sed -i 's/\r$//' /etc/nginx/templates/default.conf.template /docker-entrypoint.d/15-set-backend-url.envsh \
    && chmod +x /docker-entrypoint.d/15-set-backend-url.envsh

ENV PORT=80
EXPOSE 80
