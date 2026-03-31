# ---- Build stage ----
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Inject URLs at build time - nginx proxies everything
# Empty string = relative URL (same host) which nginx routes to backend
ENV VITE_API_URL=/api
ENV VITE_SERVER_URL=""
ENV VITE_SOCKET_URL=""

RUN npm run build

# ---- Production stage ----
FROM nginx:alpine

# Install openssl to generate self-signed cert
RUN apk add --no-cache openssl && \
    mkdir -p /etc/nginx/ssl && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
      -keyout /etc/nginx/ssl/key.pem \
      -out /etc/nginx/ssl/cert.pem \
      -subj "/C=PL/ST=Malopolska/L=Krakow/O=MissionControl/CN=localhost" && \
    apk del openssl

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80 443

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://localhost/health || exit 1

CMD ["nginx", "-g", "daemon off;"]
