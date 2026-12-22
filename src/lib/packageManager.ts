// Translates npm / npx terminal commands cleanly into pnpm or Bun equivalents
import type { PackageManagerPath } from "@/context/StackContext";

const REMOTE_DLX_TOOLS = new Set(["degit", "create-vite"]);

export function formatPackageCommand(command: string, pm: PackageManagerPath): string {
  if (pm === "npm") return command;

  let out = command;

  // 1) Translate npx: pnpm uses `dlx` for remote one-off scaffolds and `exec` for local workspace binaries; Bun uses `bunx`
  out = out.replace(/\bnpx\s+([@a-zA-Z0-9._/-]+)/g, (_m, tool: string) => {
    if (pm === "bun") return `bunx ${tool}`;
    return REMOTE_DLX_TOOLS.has(tool) ? `pnpm dlx ${tool}` : `pnpm exec ${tool}`;
  });

  // 2) Translate `npm init -y`
  out = out.replace(/\bnpm init -y\b/g, pm === "pnpm" ? "pnpm init" : "bun init -y");

  // 3) Translate `npm install -D <pkgs>` -> `pnpm add -D` / `bun add -d`
  out = out.replace(/\bnpm install -D\b/g, pm === "pnpm" ? "pnpm add -D" : "bun add -d");

  // 4) Translate `npm install <pkg...>` (with package arguments) -> `pnpm add` / `bun add`
  out = out.replace(/\bnpm install(?=\s+[@a-zA-Z])/g, pm === "pnpm" ? "pnpm add" : "bun add");

  // 5) Translate bare `npm install` (installs from existing package.json/lockfile)
  out = out.replace(/\bnpm install\b/g, pm === "pnpm" ? "pnpm install" : "bun install");

  // 6) Translate `npm run <script>`
  out = out.replace(/\bnpm run\b/g, pm === "pnpm" ? "pnpm run" : "bun run");

  // 7) Translate `npm test` (use `bun run test` so package.json's Vitest script runs instead of Bun's built-in test runner)
  out = out.replace(/\bnpm test\b/g, pm === "pnpm" ? "pnpm test" : "bun run test");

  return out;
}
