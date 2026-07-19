# OpsBreaker API — multi-stage build (Node 22).
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
# argon2 needs build toolchain for its native addon.
RUN apk add --no-cache python3 make g++ \
  && npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json* ./
RUN apk add --no-cache python3 make g++ \
  && npm install --omit=dev \
  && apk del python3 make g++
COPY --from=build /app/dist ./dist
# Migration SQL is read at runtime relative to dist/migrations.
COPY --from=build /app/src/migrations ./dist/migrations
EXPOSE 3000
CMD ["node", "dist/index.js"]
