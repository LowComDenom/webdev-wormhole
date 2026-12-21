import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type FrontendPath = "react" | "svelte" | "solid" | "vue" | "angular" | "gpui";
export type BackendPath = "none" | "express";
export type DatabasePath = "sqlite" | "drizzle" | "postgres";
export type DeploymentPath = "cloudflare-d1" | "prisma-postgres" | "local-node";

export interface StackSelection {
  frontend: FrontendPath;
  backend: BackendPath;
  database: DatabasePath;
  deployment: DeploymentPath;
}

interface StackContextValue {
  stack: StackSelection;
  setFrontend: (frontend: FrontendPath) => void;
  setBackend: (backend: BackendPath) => void;
  setDatabase: (database: DatabasePath) => void;
  setDeployment: (deployment: DeploymentPath) => void;
  resetStack: () => void;
}

export const DEFAULT_STACK: StackSelection = {
  frontend: "react",
  backend: "none",
  database: "sqlite",
  deployment: "cloudflare-d1",
};

export const FRONTEND_LABELS: Record<FrontendPath, string> = {
  react: "React 19",
  svelte: "Svelte 5",
  solid: "SolidJS 2",
  vue: "Vue 3.6",
  angular: "Angular 22",
  gpui: "GPUI (Rust)",
};

export const BACKEND_LABELS: Record<BackendPath, string> = {
  none: "No Framework (Web Std)",
  express: "Express 5",
};

export const DATABASE_LABELS: Record<DatabasePath, string> = {
  sqlite: "Raw SQLite",
  drizzle: "Drizzle ORM",
  postgres: "PostgreSQL",
};

export const DEPLOYMENT_LABELS: Record<DeploymentPath, string> = {
  "cloudflare-d1": "Cloudflare Workers + D1",
  "prisma-postgres": "Workers + Prisma Postgres",
  "local-node": "Local Node.js",
};

const STORAGE_KEY = "wormhole-stack";
const StackContext = createContext<StackContextValue | null>(null);

export function StackProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<StackSelection>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STACK;
      const parsed = JSON.parse(raw) as Partial<StackSelection>;
      return {
        frontend: parsed.frontend && parsed.frontend in FRONTEND_LABELS ? parsed.frontend : DEFAULT_STACK.frontend,
        backend: parsed.backend && parsed.backend in BACKEND_LABELS ? parsed.backend : DEFAULT_STACK.backend,
        database: parsed.database && parsed.database in DATABASE_LABELS ? parsed.database : DEFAULT_STACK.database,
        deployment: parsed.deployment && parsed.deployment in DEPLOYMENT_LABELS ? parsed.deployment : DEFAULT_STACK.deployment,
      };
    } catch {
      return DEFAULT_STACK;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stack));
    } catch {
      // ignore storage errors
    }
  }, [stack]);

  return (
    <StackContext.Provider
      value={{
        stack,
        setFrontend: (frontend) => setStack((s) => ({ ...s, frontend })),
        setBackend: (backend) => setStack((s) => ({ ...s, backend })),
        setDatabase: (database) => setStack((s) => ({ ...s, database })),
        setDeployment: (deployment) => setStack((s) => ({ ...s, deployment })),
        resetStack: () => setStack(DEFAULT_STACK),
      }}
    >
      {children}
    </StackContext.Provider>
  );
}

export function useStack() {
  const ctx = useContext(StackContext);
  if (!ctx) throw new Error("useStack must be used inside StackProvider");
  return ctx;
}
