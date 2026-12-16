# Eskepe paneli: Vite ile derlenir, nginx ile sunulur.
# Coolify bu dosyayı kullanır (Build Pack: Dockerfile, port 80).

# ── 1) Derleme ──
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# ── 2) Sunum ──
FROM nginx:1.27-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
# Sağlık kontrolü: Coolify yeni sürüme trafiği bu geçince verir (kesintisiz güncelleme).
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
