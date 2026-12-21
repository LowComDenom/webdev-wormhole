import type { Env } from "../env";

export interface AppContext {
  request: Request;
  env: Env;
  params: Record<string, string>;
  userId?: string;
}

export type Handler = (ctx: AppContext) => Promise<Response> | Response;
export type Middleware = (ctx: AppContext, next: () => Promise<Response>) => Promise<Response>;

interface Route {
  method: string;
  pattern: URLPattern;
  handler: Handler;
}

// Zero-dependency Web Standard router built on URLPattern + onion middleware composition
export class EdgeRouter {
  private routes: Route[] = [];
  private middlewares: Middleware[] = [];

  use(mw: Middleware) {
    this.middlewares.push(mw);
  }

  on(method: string, pathname: string, handler: Handler) {
    this.routes.push({ method, pattern: new URLPattern({ pathname }), handler });
  }

  async handle(request: Request, env: Env): Promise<Response | null> {
    const match = this.routes.find(
      (r) => r.method === request.method && r.pattern.test(request.url)
    );
    if (!match) return null;

    const params = (match.pattern.exec(request.url)?.pathname.groups ?? {}) as Record<string, string>;
    const ctx: AppContext = { request, env, params };

    const dispatch = async (idx: number): Promise<Response> => {
      if (idx < this.middlewares.length) {
        return this.middlewares[idx]!(ctx, () => dispatch(idx + 1));
      }
      return match.handler(ctx);
    };

    try {
      return await dispatch(0);
    } catch (err) {
      console.error("[Relay Error]", err);
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  }
}
