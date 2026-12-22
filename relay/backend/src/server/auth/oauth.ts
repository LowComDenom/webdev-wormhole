import type { Env } from "../../env";
import { parseCookie, randomToken, sha256Base64Url } from "../runtime";
import { createSessionCookie } from "./sessions";

export async function startGithubOAuth(request: Request, env: Env): Promise<Response> {
  if (!env.GITHUB_CLIENT_ID) return Response.json({ error: "GITHUB_CLIENT_ID is not configured" }, { status: 503 });
  const state = randomToken(16), codeVerifier = randomToken(32), codeChallenge = await sha256Base64Url(codeVerifier);
  const secureFlag = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  const authUrl = new URL("https://github.com/login/oauth/authorize");
  Object.entries({
    client_id: env.GITHUB_CLIENT_ID, redirect_uri: `${env.APP_ORIGIN}/api/auth/github/callback`,
    scope: "read:user user:email", state, code_challenge: codeChallenge, code_challenge_method: "S256",
  }).forEach(([k, v]) => authUrl.searchParams.set(k, v));

  const headers = new Headers({ Location: authUrl.toString() });
  headers.append("Set-Cookie", `oauth_state=${state}; HttpOnly${secureFlag}; SameSite=Lax; Path=/; Max-Age=600`);
  headers.append("Set-Cookie", `oauth_verifier=${codeVerifier}; HttpOnly${secureFlag}; SameSite=Lax; Path=/; Max-Age=600`);
  return new Response(null, { status: 302, headers });
}

export async function handleGithubCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url), code = url.searchParams.get("code"), state = url.searchParams.get("state");
  const cookieHeader = request.headers.get("Cookie");
  const expectedState = parseCookie(cookieHeader, "oauth_state"), codeVerifier = parseCookie(cookieHeader, "oauth_verifier");
  if (!code || !state || !expectedState || state !== expectedState || !codeVerifier) {
    return Response.json({ error: "Invalid OAuth state or PKCE verifier" }, { status: 400 });
  }

  const tokenJson = (await fetch("https://github.com/login/oauth/access_token", {
    method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, code_verifier: codeVerifier }),
  }).then((r) => r.json())) as { access_token?: string };
  if (!tokenJson.access_token) return Response.json({ error: "OAuth token exchange failed" }, { status: 502 });

  const ghUser = (await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}`, "User-Agent": "RelayApp" },
  }).then((r) => r.json())) as { id: number; login: string; name?: string; email?: string; avatar_url?: string };

  const providerId = String(ghUser.id);
  let userId = (await env.DB.prepare("SELECT user_id FROM oauth_accounts WHERE provider = 'github' AND provider_account_id = ?").bind(providerId).first<{ user_id: string }>())?.user_id;
  if (!userId) {
    userId = crypto.randomUUID();
    const handle = ghUser.login.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 24) || `user_${userId.slice(0, 6)}`;
    // Seed profile picture from GitHub's HTTPS avatar_url on first sign-in (user can replace/remove anytime)
    const initialAvatar = ghUser.avatar_url && /^https:\/\//i.test(ghUser.avatar_url) ? ghUser.avatar_url : null;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, email, handle) VALUES (?, ?, ?)").bind(userId, ghUser.email || `${handle}@users.noreply.github.com`, handle),
      env.DB.prepare("INSERT INTO profiles (user_id, display_name, avatar_url) VALUES (?, ?, ?)").bind(userId, ghUser.name || ghUser.login, initialAvatar),
      env.DB.prepare("INSERT INTO oauth_accounts (id, user_id, provider, provider_account_id) VALUES (?, ?, 'github', ?)").bind(crypto.randomUUID(), userId, providerId),
    ]);
  }

  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", await createSessionCookie(env.DB, userId, url.protocol === "https:"));
  headers.append("Set-Cookie", "oauth_state=; HttpOnly; Path=/; Max-Age=0");
  headers.append("Set-Cookie", "oauth_verifier=; HttpOnly; Path=/; Max-Age=0");
  return new Response(null, { status: 302, headers });
}
