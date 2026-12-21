import { defineConfig } from "drizzle-kit";

// Optional Drizzle ORM configuration targeting Cloudflare D1 SQLite
export default defineConfig({
  out: "./migrations",
  schema: "./src/db/schema.ts",
  dialect: "sqlite",
  driver: "d1-http",
});
