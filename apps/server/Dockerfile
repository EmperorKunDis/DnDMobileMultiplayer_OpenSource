FROM node:22-alpine AS base
WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
COPY apps/server/package.json ./apps/server/
COPY packages/shared-types/package.json ./packages/shared-types/
COPY packages/dice-engine/package.json ./packages/dice-engine/
RUN npm install --workspace=@dnd/server --workspace=@dnd/shared-types --workspace=@dnd/dice-engine

# Copy source
COPY tsconfig.base.json ./
COPY packages/ ./packages/
COPY apps/server/ ./apps/server/

# Build packages
RUN npm run build --workspace=@dnd/shared-types
RUN npm run build --workspace=@dnd/dice-engine

# Generate Prisma client
RUN cd apps/server && npx prisma generate

# Build server
RUN npm run build --workspace=@dnd/server

# Production image
FROM node:22-alpine
WORKDIR /app

COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/server/dist ./apps/server/dist
COPY --from=base /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=base /app/apps/server/src/prisma ./apps/server/src/prisma
COPY --from=base /app/packages/ ./packages/

EXPOSE 3001

CMD ["node", "apps/server/dist/index.js"]
