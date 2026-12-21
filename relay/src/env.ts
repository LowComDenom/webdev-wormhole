/// <reference types="@cloudflare/workers-types" />

// Typed Cloudflare Workers bindings matching relay/wrangler.jsonc
export interface Env {
  DB: D1Database;
  MEDIA: R2Bucket;
  ROOMS: DurableObjectNamespace;
  ASSETS: Fetcher;
  APP_ORIGIN: string;
  RP_ID: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  DATABASE_URL?: string;
}
