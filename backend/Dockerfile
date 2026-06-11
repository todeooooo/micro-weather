FROM node:20-alpine AS builder

WORKDIR /app

# Install OpenSSL (required by Prisma schema engine binary)
RUN apk add --no-cache openssl

# Install ALL dependencies (including dev)
COPY package*.json ./
RUN npm install --legacy-peer-deps

# Copy source
COPY . .

# Generate Prisma client
RUN node_modules/.bin/prisma generate

# Build NestJS
RUN npm run build

# ─── Production stage ────────────────────────────────────────────────
FROM node:20-alpine AS production

WORKDIR /app

# Install wget for healthcheck + openssl for Prisma schema engine
RUN apk add --no-cache wget openssl

# Install production deps
COPY package*.json ./
RUN npm install --only=production --legacy-peer-deps

# Copy compiled app
COPY --from=builder /app/dist ./dist

# Copy Prisma: client runtime + generated client + schema + CLI
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/node_modules/prisma ./node_modules/prisma
COPY prisma ./prisma

# Startup script
COPY docker-entrypoint.sh ./
RUN chmod +x docker-entrypoint.sh

EXPOSE 3001

CMD ["./docker-entrypoint.sh"]
