// Prisma 7 configuration for deploying Relay with pooled Prisma Postgres on Cloudflare Workers
import "dotenv/config"; // Loads DATABASE_URL from .env during local CLI migrations
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  // Path to the declarative Prisma schema file defining Relay's PostgreSQL models
  schema: "prisma/schema.prisma",
  // Directory where versioned SQL migrations live for `npx prisma migrate deploy`
  migrations: {
    path: "prisma/migrations",
  },
  // Prisma 7 moves datasource URLs out of schema.prisma into type-safe prisma.config.ts
  datasource: {
    url: env("DATABASE_URL"),
  },
});
