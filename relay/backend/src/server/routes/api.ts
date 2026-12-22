import { z } from "zod";
import { createConversationAtomic, getConversationMessages, getUserStatistics, isConversationMember, upsertProfile } from "../../db/queries";
import { rankConversationMessages } from "../../shared/search";
import { CreateConversationSchema, RegisterDemoUserSchema, SendMessageSchema, UpdateProfileSchema } from "../../shared/validators";
import { handleGithubCallback, startGithubOAuth } from "../auth/oauth";
import { finishPasskeyLogin, finishPasskeyRegistration, startPasskeyLogin, startPasskeyRegistration } from "../auth/passkeys";
import { clearSession, createSessionCookie, resolveSessionUser } from "../auth/sessions";
import { EdgeRouter, type AppContext } from "../router";
import { handleAvatarDelete, handleAvatarUpload, handleMediaUpload } from "./media";

const unauth = () => Response.json({ error: "Unauthorized" }, { status: 401 });
const forbidden = () => Response.json({ error: "Forbidden" }, { status: 403 });

async function requireMember(ctx: AppContext): Promise<{ userId: string; convId: string } | Response> {
  if (!ctx.userId) return unauth();
  const convId = ctx.params.id!;
  return (await isConversationMember(ctx.env.DB, convId, ctx.userId)) ? { userId: ctx.userId, convId } : forbidden();
}

export function buildApiRouter(): EdgeRouter {
  const router = new EdgeRouter();

  router.use(async (ctx, next) => {
    ctx.userId = (await resolveSessionUser(ctx.env.DB, ctx.request)) ?? undefined;
    return next();
  });

  // --- Accounts & Auth ---
  router.on("GET", "/api/auth/github", (ctx) => startGithubOAuth(ctx.request, ctx.env));
  router.on("GET", "/api/auth/github/callback", (ctx) => handleGithubCallback(ctx.request, ctx.env));
  router.on("POST", "/api/auth/passkey/register/start", (ctx) => (ctx.userId ? startPasskeyRegistration(ctx.request, ctx.env, ctx.userId) : unauth()));
  router.on("POST", "/api/auth/passkey/register/finish", (ctx) => (ctx.userId ? finishPasskeyRegistration(ctx.request, ctx.env, ctx.userId) : unauth()));
  router.on("POST", "/api/auth/passkey/login/start", (ctx) => startPasskeyLogin(ctx.request, ctx.env));
  router.on("POST", "/api/auth/passkey/login/finish", (ctx) => finishPasskeyLogin(ctx.request, ctx.env));

  router.on("POST", "/api/auth/dev-register", async (ctx) => {
    const parsed = RegisterDemoUserSchema.safeParse(await ctx.request.json());
    if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    const existing = await ctx.env.DB.prepare("SELECT id FROM users WHERE handle = ? OR email = ?").bind(parsed.data.handle, parsed.data.email).first<{ id: string }>();
    const userId = existing?.id ?? crypto.randomUUID();
    if (!existing) {
      await ctx.env.DB.batch([
        ctx.env.DB.prepare("INSERT INTO users (id, email, handle) VALUES (?, ?, ?)").bind(userId, parsed.data.email, parsed.data.handle),
        ctx.env.DB.prepare("INSERT INTO profiles (user_id, display_name) VALUES (?, ?)").bind(userId, parsed.data.displayName),
      ]);
    }
    const cookie = await createSessionCookie(ctx.env.DB, userId, new URL(ctx.request.url).protocol === "https:");
    return Response.json({ ok: true, userId }, { status: 201, headers: { "Set-Cookie": cookie } });
  });

  router.on("POST", "/api/auth/logout", async (ctx) => Response.json({ ok: true }, { headers: { "Set-Cookie": await clearSession(ctx.env.DB, ctx.request) } }));

  // --- Profiles ---
  router.on("GET", "/api/me", async (ctx) => {
    if (!ctx.userId) return Response.json({ user: null });
    const user = await ctx.env.DB.prepare(
      "SELECT u.id, u.email, u.handle, p.display_name AS displayName, p.bio, p.status_text AS statusText, p.accent_color AS accentColor, p.avatar_url AS avatarUrl FROM users u INNER JOIN profiles p ON p.user_id = u.id WHERE u.id = ?"
    ).bind(ctx.userId).first();
    return Response.json({ user });
  });

  router.on("PATCH", "/api/profile", async (ctx) => {
    if (!ctx.userId) return unauth();
    const parsed = UpdateProfileSchema.safeParse(await ctx.request.json());
    if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    return Response.json({ ok: true, profile: await upsertProfile(ctx.env.DB, { userId: ctx.userId, ...parsed.data }) });
  });

  router.on("POST", "/api/profile/avatar", (ctx) => (ctx.userId ? handleAvatarUpload(ctx.request, ctx.env, ctx.userId) : unauth()));
  router.on("DELETE", "/api/profile/avatar", (ctx) => (ctx.userId ? handleAvatarDelete(ctx.env, ctx.userId) : unauth()));

  router.on("GET", "/api/users", async (ctx) => {
    if (!ctx.userId) return unauth();
    const res = await ctx.env.DB.prepare(
      "SELECT u.id, u.handle, p.display_name AS displayName, p.status_text AS statusText, p.accent_color AS accentColor, p.avatar_url AS avatarUrl FROM users u INNER JOIN profiles p ON p.user_id = u.id ORDER BY p.display_name ASC"
    ).all();
    return Response.json({ users: res.results ?? [] });
  });

  // --- Direct Messages & 3+ Person Groups ---
  router.on("GET", "/api/conversations", async (ctx) => {
    if (!ctx.userId) return unauth();
    const res = await ctx.env.DB.prepare(
      "SELECT c.id, c.kind, c.title, COUNT(cm2.user_id) AS memberCount FROM conversations c INNER JOIN conversation_members cm ON cm.conversation_id = c.id AND cm.user_id = ? INNER JOIN conversation_members cm2 ON cm2.conversation_id = c.id GROUP BY c.id ORDER BY c.created_at DESC"
    ).bind(ctx.userId).all();
    return Response.json({ conversations: res.results ?? [] });
  });

  router.on("POST", "/api/conversations", async (ctx) => {
    if (!ctx.userId) return unauth();
    const parsed = CreateConversationSchema.safeParse(await ctx.request.json());
    if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    const created = parsed.data.kind === "dm"
      ? await createConversationAtomic(ctx.env.DB, "dm", ctx.userId, [parsed.data.peerUserId])
      : await createConversationAtomic(ctx.env.DB, "group", ctx.userId, parsed.data.memberIds, parsed.data.title);
    return Response.json({ ok: true, conversation: created }, { status: 201 });
  });

  // --- Messages, Search, Media & Stats ---
  router.on("GET", "/api/conversations/:id/messages", async (ctx) => {
    const auth = await requireMember(ctx);
    if (auth instanceof Response) return auth;
    const before = new URL(ctx.request.url).searchParams.get("before");
    return Response.json({ messages: await getConversationMessages(ctx.env.DB, auth.convId, before ? Number(before) : undefined) });
  });

  router.on("POST", "/api/conversations/:id/messages", async (ctx) => {
    const auth = await requireMember(ctx);
    if (auth instanceof Response) return auth;
    const parsed = SendMessageSchema.safeParse(await ctx.request.json());
    if (!parsed.success) return Response.json({ error: z.flattenError(parsed.error) }, { status: 400 });
    const id = crypto.randomUUID(), createdAt = Math.floor(Date.now() / 1000);
    await ctx.env.DB.prepare("INSERT INTO messages (id, conversation_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(id, auth.convId, auth.userId, parsed.data.body, createdAt).run();
    return Response.json({ ok: true, id, conversationId: auth.convId, body: parsed.data.body, createdAt }, { status: 201 });
  });

  router.on("GET", "/api/conversations/:id/search", async (ctx) => {
    const auth = await requireMember(ctx);
    if (auth instanceof Response) return auth;
    const q = new URL(ctx.request.url).searchParams.get("q") ?? "";
    const messages = await getConversationMessages(ctx.env.DB, auth.convId, undefined, 250);
    return Response.json({ query: q, hits: rankConversationMessages(messages, q) });
  });

  router.on("POST", "/api/media/upload", (ctx) => (ctx.userId ? handleMediaUpload(ctx.request, ctx.env, ctx.userId) : unauth()));
  router.on("GET", "/api/stats", async (ctx) => (ctx.userId ? Response.json({ stats: await getUserStatistics(ctx.env.DB) }) : unauth()));

  return router;
}
