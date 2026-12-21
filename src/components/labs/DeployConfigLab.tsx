import { useState } from "react";
import { Cloud } from "lucide-react";
import { useStack } from "@/context/StackContext";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/lesson/CodeBlock";

export function DeployConfigLab() {
  const { stack } = useStack();
  const [appName, setAppName] = useState("relay-messaging");
  const [dbName, setDbName] = useState("relay-db");
  const [r2Bucket, setR2Bucket] = useState("relay-media");
  const [enableDurableObjects, setEnableDurableObjects] = useState(true);
  const [enablePrismaPg, setEnablePrismaPg] = useState(stack.deployment === "prisma-postgres");

  const wranglerJsonc = `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "${appName || "relay-messaging"}",
  "main": "src/worker.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "${dbName || "relay-db"}",
      "database_id": "REPLACE_WITH_D1_UUID"
    }
  ],
  "r2_buckets": [
    {
      "binding": "MEDIA",
      "bucket_name": "${r2Bucket || "relay-media"}"
    }
  ]${
    enableDurableObjects
      ? `,
  "durable_objects": {
    "bindings": [{ "name": "ROOMS", "class_name": "ChatRoom" }]
  }`
      : ""
  }${
    enablePrismaPg
      ? `,
  "vars": {
    "DB_PROVIDER": "prisma-postgres"
  }`
      : ""
  }
}`;

  const drizzleConfig = `import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./migrations",
  schema: "./src/db/schema.ts",
  dialect: "${enablePrismaPg ? "postgresql" : "sqlite"}",
  ${enablePrismaPg ? 'dbCredentials: { url: process.env.DATABASE_URL! },' : 'driver: "d1-http",'}
});`;

  const prismaSchema = `generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"
  runtime  = "cloudflare"
}

datasource db {
  provider = "postgresql"
  // Configured in prisma.config.ts in Prisma 7
}

model User {
  id       String    @id @default(cuid())
  email    String    @unique
  handle   String    @unique
  messages Message[]
}

model Message {
  id             String   @id @default(cuid())
  conversationId String
  senderId       String
  sender         User     @relation(fields: [senderId], references: [id])
  body           String
  createdAt      BigInt
  @@index([conversationId, createdAt(sort: Desc)])
}`;

  const prismaConfig = `import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});`;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-amber-500" />
          <span className="text-sm font-semibold">Interactive Deployment Config Generator</span>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1 text-xs">
            <span className="font-medium text-muted-foreground">Worker Name</span>
            <Input value={appName} onChange={(e) => setAppName(e.target.value)} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-muted-foreground">D1 Database Name</span>
            <Input value={dbName} onChange={(e) => setDbName(e.target.value)} />
          </label>
          <label className="space-y-1 text-xs">
            <span className="font-medium text-muted-foreground">R2 Media Bucket</span>
            <Input value={r2Bucket} onChange={(e) => setR2Bucket(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={enableDurableObjects}
              onCheckedChange={(v) => setEnableDurableObjects(Boolean(v))}
            />
            Include Durable Objects (WebSocket Rooms)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox
              checked={enablePrismaPg}
              onCheckedChange={(v) => setEnablePrismaPg(Boolean(v))}
            />
            Enable Optional Prisma Postgres Path
          </label>
        </div>

        <Tabs defaultValue="wrangler">
          <TabsList>
            <TabsTrigger value="wrangler">wrangler.jsonc</TabsTrigger>
            <TabsTrigger value="drizzle">drizzle.config.ts</TabsTrigger>
            <TabsTrigger value="prisma">prisma/schema.prisma</TabsTrigger>
            <TabsTrigger value="prisma-config">prisma.config.ts</TabsTrigger>
          </TabsList>
          <TabsContent value="wrangler">
            <CodeBlock code={wranglerJsonc} language="json" filename="wrangler.jsonc" />
          </TabsContent>
          <TabsContent value="drizzle">
            <CodeBlock code={drizzleConfig} language="typescript" filename="drizzle.config.ts" />
          </TabsContent>
          <TabsContent value="prisma">
            <CodeBlock code={prismaSchema} language="prisma" filename="prisma/schema.prisma" />
          </TabsContent>
          <TabsContent value="prisma-config">
            <CodeBlock code={prismaConfig} language="typescript" filename="prisma.config.ts" />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
