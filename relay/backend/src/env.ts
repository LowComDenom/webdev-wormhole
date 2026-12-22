// Typed Cloudflare Workers bindings matching relay/backend/wrangler.jsonc (global types from `wrangler types`)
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
