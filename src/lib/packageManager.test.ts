import { describe, expect, it } from "vitest";
import { formatPackageCommand } from "./packageManager";

describe("formatPackageCommand", () => {
  it("leaves commands unchanged for npm", () => {
    const cmd = "cd relay/backend && npm init -y && npm install zod && npm install -D vitest && npx wrangler deploy && npm test";
    expect(formatPackageCommand(cmd, "npm")).toBe(cmd);
  });

  it("translates npm and npx commands cleanly for pnpm", () => {
    expect(formatPackageCommand("npm init -y && npm install zod && npm install -D typescript vitest", "pnpm")).toBe(
      "pnpm init && pnpm add zod && pnpm add -D typescript vitest"
    );
    expect(formatPackageCommand("cd relay/backend && npm install && npm run dev", "pnpm")).toBe(
      "cd relay/backend && pnpm install && pnpm run dev"
    );
    expect(formatPackageCommand("npx degit LowComDenom/webdev-wormhole/relay my-relay-app", "pnpm")).toBe(
      "pnpm dlx degit LowComDenom/webdev-wormhole/relay my-relay-app"
    );
    expect(formatPackageCommand("npx wrangler deploy && npm test", "pnpm")).toBe(
      "pnpm exec wrangler deploy && pnpm test"
    );
  });

  it("translates npm and npx commands cleanly for Bun (including bun run test)", () => {
    expect(formatPackageCommand("npm init -y && npm install zod && npm install -D typescript vitest", "bun")).toBe(
      "bun init -y && bun add zod && bun add -d typescript vitest"
    );
    expect(formatPackageCommand("Set-Location relay/backend; npm install; npm run typecheck; if ($LASTEXITCODE -eq 0) { npm test }", "bun")).toBe(
      "Set-Location relay/backend; bun install; bun run typecheck; if ($LASTEXITCODE -eq 0) { bun run test }"
    );
    expect(formatPackageCommand("npx degit LowComDenom/webdev-wormhole/relay my-relay-app && npx wrangler deploy", "bun")).toBe(
      "bunx degit LowComDenom/webdev-wormhole/relay my-relay-app && bunx wrangler deploy"
    );
  });
});
