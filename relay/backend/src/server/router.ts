// Zero-dependency Web Standard router built on URLPattern + onion middleware composition
import type { Env } from "../env";

// Shared per-request context passed through every middleware layer and into the matched route handler
export interface AppContext {
  request: Request;
  env: Env;
  params: Record<string, string>; // Named path segments extracted by URLPattern (e.g. :id)
  userId?: string;                // Populated by session-auth middleware when a valid cookie is present
}

export type Handler = (ctx: AppContext) => Promise<Response> | Response;
export type Middleware = (ctx: AppContext, next: () => Promise<Response>) => Promise<Response>;

export class EdgeRouter {
  private routes: Array<{ method: string; pattern: URLPattern; handler: Handler }> = [];
  private middlewares: Middleware[] = [];

  // Register a global middleware layer (runs in FIFO registration order like an onion)
  use(mw: Middleware) { this.middlewares.push(mw); }

  // Register an HTTP route; Web Standard URLPattern compiles `:id` path parameters natively
  on(method: string, pathname: string, handler: Handler) {
    this.routes.push({ method, pattern: new URLPattern({ pathname }), handler });
  }

  async handle(request: Request, env: Env): Promise<Response | null> {
    // 1) Find the first route matching both HTTP method and URL pathname pattern
    const match = this.routes.find((r) => r.method === request.method && r.pattern.test(request.url));
    if (!match) return null; // Caller can fall through to 404 or static assets

    // 2) Extract named URL params (e.g., `/api/conversations/:id/messages` -> `{ id: "..." }`)
    const params = (match.pattern.exec(request.url)?.pathname.groups ?? {}) as Record<string, string>;
    const ctx: AppContext = { request, env, params };

    // 3) Recursive onion dispatcher: middleware[0] -> [1] -> ... -> matched route handler -> back out
    const dispatch = async (i: number): Promise<Response> =>
      i < this.middlewares.length ? this.middlewares[i]!(ctx, () => dispatch(i + 1)) : match.handler(ctx);

    // 4) Centralized error boundary prevents uncaught exceptions from leaking stack traces
    try {
      return await dispatch(0);
    } catch (err) {
      console.error("[Relay Error]", err);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  }
}
