# Multi-stage Dockerfile for production
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY tsconfig*.json ./
COPY src/ ./src/

RUN npm run build

# Production Runner
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Pre-create storage directory and assign full ownership to unprivileged node user
RUN mkdir -p /app/storage && chown -R node:node /app

COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev

COPY --from=builder --chown=node:node /app/dist ./dist

EXPOSE 5000

USER node

CMD ["node", "dist/server.js"]

