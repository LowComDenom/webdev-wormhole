import { z } from "zod";
import {
  createConversationAtomic,
  getConversationMessages,
  getUserStatistics,
  isConversationMember,
  upsertProfile,
} from "../../db/queries";
import { rankConversationMessages } from "../../shared/search";
import {
  CreateConversationSchema,
  RegisterDemoUserSchema,
  SendMessageSchema,
  UpdateProfileSchema,
} from "../../shared/validators";
import { handleGithubCallback, startGithubOAuth } from "../auth/oauth";
import {
  finishPasskeyLogin,
  finishPasskeyRegistration,
  startPasskeyLogin,
  startPasskeyRegistration,
} from "../auth/passkeys";
import { clearSession, createSessionCookie, resolveSessionUser } from "../auth/sessions";
import { EdgeRouter } from "../router";
import { handleMediaUpload } from "./media";

export function buildApiRouter(): EdgeRouter {
  const router = new EdgeRouter();

  // Auth session middleware: resolves ctx.userId from the hashed HttpOnly session cookie
  router.use(async (ctx, next) => {
    ctx.userId = (await resolveSessionUser(ctx.env.DB, ctx.request)) ?? undefined;
    return next();
  });

  // --- Accounts & Auth ---
  router.on("GET", "/api/auth/github", (ctx) => startGithubOAuth(ctx.request, ctx.env));
  router.on("GET", "/api/auth/github/callback", (ctx) => handleGithubCallback(ctx.request, ctx.env));

  router.on("POST", "/api/auth/passkey/register/start", (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return startPasskeyRegistration(ctx.request, ctx.env, ctx.userId);
  });
  router.on("POST", "/api/auth/passkey/register/finish", (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return finishPasskeyRegistration(ctx.request, ctx.env, ctx.userId);
  });
  router.on("POST", "/api/auth/passkey/login/start", (ctx) => startPasskeyLogin(ctx.request, ctx.env));
  router.on("POST", "/api/auth/passkey/login/finish", (ctx) => finishPasskeyLogin(ctx.request, ctx.env));

  // Quick local-dev account sign-in/create so developers can test before wiring GitHub OAuth keys
  router.on("POST", "/api/auth/dev-register", async (ctx) => {
    const parsed = RegisterDemoUserSchema.safeParse(await ctx.request.json());
    if (!parsed.success) {
      return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    }
    const existing = await ctx.env.DB.prepare("SELECT id FROM users WHERE handle = ? OR email = ?")
      .bind(parsed.data.handle, parsed.data.email)
      .first<{ id: string }>();

    const userId = existing?.id ?? crypto.randomUUID();
    if (!existing) {
      await ctx.env.DB.batch([
        ctx.env.DB.prepare("INSERT INTO users (id, email, handle) VALUES (?, ?, ?)")
          .bind(userId, parsed.data.email, parsed.data.handle),
        ctx.env.DB.prepare("INSERT INTO profiles (user_id, display_name) VALUES (?, ?)")
          .bind(userId, parsed.data.displayName),
      ]);
    }
    const secure = new URL(ctx.request.url).protocol === "https:";
    const cookie = await createSessionCookie(ctx.env.DB, userId, secure);
    return Response.json({ ok: true, userId }, { status: 201, headers: { "Set-Cookie": cookie } });
  });

  router.on("POST", "/api/auth/logout", async (ctx) => {
    const cookie = await clearSession(ctx.env.DB, ctx.request);
    return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie } });
  });

  // --- Profiles ---
  router.on("GET", "/api/me", async (ctx) => {
    if (!ctx.userId) return Response.json({ user: null });
    const user = await ctx.env.DB.prepare(
      `SELECT u.id, u.email, u.handle, p.display_name AS displayName, p.bio,
              p.status_text AS statusText, p.accent_color AS accentColor
       FROM users u INNER JOIN profiles p ON p.user_id = u.id WHERE u.id = ?`
    )
      .bind(ctx.userId)
      .first();
    return Response.json({ user });
  });

  router.on("PATCH", "/api/profile", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = UpdateProfileSchema.safeParse(await ctx.request.json());
    if (!parsed.success) {
      return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    }
    const profile = await upsertProfile(ctx.env.DB, { userId: ctx.userId, ...parsed.data });
    return Response.json({ ok: true, profile });
  });

  router.on("GET", "/api/users", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const res = await ctx.env.DB.prepare(
      `SELECT u.id, u.handle, p.display_name AS displayName, p.status_text AS statusText, p.accent_color AS accentColor
       FROM users u INNER JOIN profiles p ON p.user_id = u.id ORDER BY p.display_name ASC`
    ).all();
    return Response.json({ users: res.results ?? [] });
  });

  // --- Direct Messages & 3+ Person Groups ---
  router.on("GET", "/api/conversations", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const res = await ctx.env.DB.prepare(
      `SELECT c.id, c.kind, c.title, COUNT(cm2.user_id) AS memberCount
       FROM conversations c
       INNER JOIN conversation_members cm ON cm.conversation_id = c.id AND cm.user_id = ?
       INNER JOIN conversation_members cm2 ON cm2.conversation_id = c.id
       GROUP BY c.id ORDER BY c.created_at DESC`
    )
      .bind(ctx.userId)
      .all();
    return Response.json({ conversations: res.results ?? [] });
  });

  router.on("POST", "/api/conversations", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const parsed = CreateConversationSchema.safeParse(await ctx.request.json());
    if (!parsed.success) {
      return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    }
    const created =
      parsed.data.kind === "dm"
        ? await createConversationAtomic(ctx.env.DB, "dm", ctx.userId, [parsed.data.peerUserId])
        : await createConversationAtomic(ctx.env.DB, "group", ctx.userId, parsed.data.memberIds, parsed.data.title);
    return Response.json({ ok: true, conversation: created }, { status: 201 });
  });

  // --- Messages (Keyset Paginated) ---
  router.on("GET", "/api/conversations/:id/messages", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const convId = ctx.params.id!;
    if (!(await isConversationMember(ctx.env.DB, convId, ctx.userId))) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    const beforeParam = new URL(ctx.request.url).searchParams.get("before");
    const before = beforeParam ? Number(beforeParam) : undefined;
    const messages = await getConversationMessages(ctx.env.DB, convId, before);
    return Response.json({ messages });
  });

  router.on("POST", "/api/conversations/:id/messages", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const convId = ctx.params.id!;
    if (!(await isConversationMember(ctx.env.DB, convId, ctx.userId))) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    const parsed = SendMessageSchema.safeParse(await ctx.request.json());
    if (!parsed.success) {
      return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    }
    const id = crypto.randomUUID();
    const createdAt = Math.floor(Date.now() / 1000);
    await ctx.env.DB.prepare(
      "INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, convId, ctx.userId, parsed.data.body, createdAt)
      .run();

    return Response.json({ ok: true, id, conversationId: convId, body: parsed.data.body, createdAt }, { status: 201 });
  });

  // --- Group-Wide Content & Attachment Search ---
  router.on("GET", "/api/conversations/:id/search", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const convId = ctx.params.id!;
    if (!(await isConversationMember(ctx.env.DB, convId, ctx.userId))) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    const q = new URL(ctx.request.url).searchParams.get("q") ?? "";
    const messages = await getConversationMessages(ctx.env.DB, convId, undefined, 250);
    const hits = rankConversationMessages(messages, q);
    return Response.json({ query: q, hits });
  });

  // --- Media Uploads ---
  router.on("POST", "/api/media/upload", (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    return handleMediaUpload(ctx.request, ctx.env, ctx.userId);
  });

  // --- User Statistics ---
  router.on("GET", "/api/stats", async (ctx) => {
    if (!ctx.userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
    const stats = await getUserStatistics(ctx.env.DB);
    return Response.json({ stats });
  });

  return router;
}
