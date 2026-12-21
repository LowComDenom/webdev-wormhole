import { useState } from "react";
import { Cloud } from "lucide-react";
import { useStack } from "@/context/StackContext";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeBlock } from "@/components/lesson/CodeBlock";
import { LabFrame } from "./LabFrame";
import prismaSchema from "../../../relay/backend/prisma/schema.prisma?raw";
import prismaConfig from "../../../relay/backend/prisma.config.ts?raw";

export function DeployConfigLab() {
  const { stack } = useStack();
  const [appName, setAppName] = useState("relay-messaging");
  const [dbName, setDbName] = useState("relay-db");
  const [r2Bucket, setR2Bucket] = useState("relay-media");
  const [enableDO, setEnableDO] = useState(true);
  const [enablePg, setEnablePg] = useState(stack.deployment === "prisma-postgres");

  const wranglerJsonc = `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "${appName || "relay-messaging"}",
  "main": "src/worker.ts",
  "compatibility_date": "2026-12-01",
  "compatibility_flags": ["nodejs_compat"],
  "d1_databases": [{ "binding": "DB", "database_name": "${dbName || "relay-db"}", "database_id": "REPLACE_WITH_D1_UUID" }],
  "r2_buckets": [{ "binding": "MEDIA", "bucket_name": "${r2Bucket || "relay-media"}" }]${
    enableDO ? ',\n  "durable_objects": { "bindings": [{ "name": "ROOMS", "class_name": "ChatRoom" }] }' : ""
  }${enablePg ? ',\n  "vars": { "DB_PROVIDER": "prisma-postgres" }' : ""}
}`;

  const drizzleConfig = `import { defineConfig } from "drizzle-kit";

export default defineConfig({
  out: "./migrations",
  schema: "./src/db/schema.ts",
  dialect: "${enablePg ? "postgresql" : "sqlite"}",
  ${enablePg ? 'dbCredentials: { url: process.env.DATABASE_URL! },' : 'driver: "d1-http",'}
});`;

  return (
    <LabFrame icon={<Cloud className="h-4 w-4 text-amber-500" />} title="Interactive Deployment Config Generator">
      <div className="p-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ["Worker Name", appName, setAppName],
            ["D1 Database Name", dbName, setDbName],
            ["R2 Media Bucket", r2Bucket, setR2Bucket],
          ].map(([label, val, set]) => (
            <label key={label as string} className="space-y-1 text-xs">
              <span className="font-medium text-muted-foreground">{label as string}</span>
              <Input value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)} />
            </label>
          ))}
        </div>

        <div className="flex flex-wrap gap-5 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox checked={enableDO} onCheckedChange={(v) => setEnableDO(Boolean(v))} />
            Include Durable Objects (WebSocket Rooms)
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <Checkbox checked={enablePg} onCheckedChange={(v) => setEnablePg(Boolean(v))} />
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
          <TabsContent value="wrangler"><CodeBlock code={wranglerJsonc} language="json" filename="wrangler.jsonc" /></TabsContent>
          <TabsContent value="drizzle"><CodeBlock code={drizzleConfig} language="typescript" filename="drizzle.config.ts" /></TabsContent>
          <TabsContent value="prisma"><CodeBlock code={prismaSchema.trim()} language="prisma" filename="prisma/schema.prisma" /></TabsContent>
          <TabsContent value="prisma-config"><CodeBlock code={prismaConfig.trim()} language="typescript" filename="prisma.config.ts" /></TabsContent>
        </Tabs>
      </div>
    </LabFrame>
  );
}
