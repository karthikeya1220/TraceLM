FROM node:20-alpine AS builder
WORKDIR /app

# Copy root configurations and workspace manifests
COPY package*.json tsconfig.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/ingestion/package.json ./apps/ingestion/
COPY apps/web/package.json ./apps/web/
COPY packages/sdk/package.json ./packages/sdk/

# Install dependencies (workspaces will be linked)
RUN npm ci

# Copy the rest of the monorepo code
COPY . .

# Generate Prisma client
RUN npx prisma generate --schema=apps/api/prisma/schema.prisma

# Build all packages and applications
RUN npm run build

# Runner stage
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production

COPY --from=builder /app /app

EXPOSE 3001
CMD ["npm", "start", "-w", "ingestion"]
