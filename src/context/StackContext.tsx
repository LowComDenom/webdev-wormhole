import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type FrontendPath = "react" | "svelte" | "solid" | "vue" | "angular" | "gpui";
export type BackendPath = "none" | "express";
export type DatabasePath = "sqlite" | "drizzle" | "postgres";
export type ShellPath = "bash" | "powershell";
export type PackageManagerPath = "npm" | "pnpm" | "bun";
export type DeploymentPath = "cloudflare-d1" | "prisma-postgres" | "local-node";

export interface StackSelection { frontend: FrontendPath; backend: BackendPath; database: DatabasePath; shell: ShellPath; packageManager: PackageManagerPath; deployment: DeploymentPath }
export const DEFAULT_STACK: StackSelection = { frontend: "react", backend: "none", database: "sqlite", shell: "bash", packageManager: "npm", deployment: "cloudflare-d1" };

export const FRONTEND_LABELS: Record<FrontendPath, string> = {
  react: "React 19", svelte: "Svelte 5", solid: "SolidJS 2", vue: "Vue 3.6", angular: "Angular 22", gpui: "GPUI (Rust)",
};
export const BACKEND_LABELS: Record<BackendPath, string> = { none: "No Framework (Web Std)", express: "Express 5" };
export const DATABASE_LABELS: Record<DatabasePath, string> = { sqlite: "Raw SQLite", drizzle: "Drizzle ORM", postgres: "PostgreSQL" };
export const SHELL_LABELS: Record<ShellPath, string> = { bash: "Bash (macOS/Linux)", powershell: "PowerShell (Windows/7+)" };
export const PACKAGE_MANAGER_LABELS: Record<PackageManagerPath, string> = { npm: "npm", pnpm: "pnpm", bun: "Bun" };
export const DEPLOYMENT_LABELS: Record<DeploymentPath, string> = {
  "cloudflare-d1": "Cloudflare Workers + D1", "prisma-postgres": "Workers + Prisma Postgres", "local-node": "Local Node.js",
};

interface StackContextValue {
  stack: StackSelection;
  setFrontend: (f: FrontendPath) => void;
  setBackend: (b: BackendPath) => void;
  setDatabase: (d: DatabasePath) => void;
  setShell: (s: ShellPath) => void;
  setPackageManager: (p: PackageManagerPath) => void;
  setDeployment: (d: DeploymentPath) => void;
  resetStack: () => void;
}

const KEY = "wormhole-stack";
const StackContext = createContext<StackContextValue | null>(null);

export function StackProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<StackSelection>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(KEY) ?? "") as Partial<StackSelection>;
      return {
        frontend: p.frontend && p.frontend in FRONTEND_LABELS ? p.frontend : DEFAULT_STACK.frontend,
        backend: p.backend && p.backend in BACKEND_LABELS ? p.backend : DEFAULT_STACK.backend,
        database: p.database && p.database in DATABASE_LABELS ? p.database : DEFAULT_STACK.database,
        shell: p.shell && p.shell in SHELL_LABELS ? p.shell : DEFAULT_STACK.shell,
        packageManager: p.packageManager && p.packageManager in PACKAGE_MANAGER_LABELS ? p.packageManager : DEFAULT_STACK.packageManager,
        deployment: p.deployment && p.deployment in DEPLOYMENT_LABELS ? p.deployment : DEFAULT_STACK.deployment,
      };
    } catch { return DEFAULT_STACK; }
  });

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(stack)); } catch { /* ignore */ }
  }, [stack]);

  return (
    <StackContext
      value={{
        stack,
        setFrontend: (frontend) => setStack((s) => ({ ...s, frontend })),
        setBackend: (backend) => setStack((s) => ({ ...s, backend })),
        setDatabase: (database) => setStack((s) => ({ ...s, database })),
        setShell: (shell) => setStack((s) => ({ ...s, shell })),
        setPackageManager: (packageManager) => setStack((s) => ({ ...s, packageManager })),
        setDeployment: (deployment) => setStack((s) => ({ ...s, deployment })),
        resetStack: () => setStack(DEFAULT_STACK),
      }}
    >
      {children}
    </StackContext>
  );
}

export function useStack() {
  const ctx = useContext(StackContext);
  if (!ctx) throw new Error("useStack must be used inside StackProvider");
  return ctx;
}
