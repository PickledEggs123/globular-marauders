# --- Stage 1: Install dependencies ---
FROM node:24-alpine AS deps
WORKDIR /app

ARG _GITHUB_ACCESS_TOKEN

COPY package.json package-lock.json* ./
RUN echo "//npm.pkg.github.com/:_authToken=${_GITHUB_ACCESS_TOKEN}" >> ~/.npmrc
RUN npm install
RUN rm -f ~/.npmrc

# --- Stage 2: Build Next.js ---
FROM node:24-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Disable Next.js telemetry during build
ENV NEXT_TELEMETRY_DISABLED=1
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ENV NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=${NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN}
RUN npx prisma generate
RUN npx yes | npx next-ws patch
RUN npx next-ws verify
RUN npm run build

# --- Stage 3: Production Runner with Nginx ---
FROM node:24-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV HOSTNAME=localhost
ENV NEXT_TELEMETRY_DISABLED=1

# Install Nginx and clean up apk cache
RUN apk add --no-cache nginx
RUN apk add --no-cache nginx-mod-http-brotli

# Copy built Next.js app, node_modules, and WebSocket server
COPY --from=builder /app/build/standalone ./
COPY --from=builder /app/public ./public
COPY --from=builder /app/build/static ./build/static
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
#COPY --from=builder /app/ws-server.js ./ws-server.js

# Copy Nginx config and startup script
COPY nginx.conf /etc/nginx/nginx.conf
COPY start.sh ./start.sh
RUN chmod +x ./start.sh

# Cloud Run defaults to port 8080
EXPOSE 8080

CMD ["./start.sh"]
