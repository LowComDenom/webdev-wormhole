import type { Env } from "../../env";
import { parseCookie, randomToken, sha256Base64Url } from "../runtime";
import { createSessionCookie } from "./sessions";

// Step 1 of GitHub OAuth 2.0 + PKCE (S256): generate state + verifier and redirect to GitHub
export async function startGithubOAuth(request: Request, env: Env): Promise<Response> {
  if (!env.GITHUB_CLIENT_ID) {
    return Response.json({ error: "GITHUB_CLIENT_ID is not configured" }, { status: 503 });
  }

  const state = randomToken(16);
  const codeVerifier = randomToken(32);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const secure = new URL(request.url).protocol === "https:";
  const secureFlag = secure ? "; Secure" : "";

  const authUrl = new URL("https://github.com/login/oauth/authorize");
  authUrl.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  authUrl.searchParams.set("redirect_uri", `${env.APP_ORIGIN}/api/auth/github/callback`);
  authUrl.searchParams.set("scope", "read:user user:email");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const headers = new Headers({ Location: authUrl.toString() });
  headers.append("Set-Cookie", `oauth_state=${state}; HttpOnly${secureFlag}; SameSite=Lax; Path=/; Max-Age=600`);
  headers.append("Set-Cookie", `oauth_verifier=${codeVerifier}; HttpOnly${secureFlag}; SameSite=Lax; Path=/; Max-Age=600`);
  return new Response(null, { status: 302, headers });
}

// Step 2 of GitHub OAuth 2.0 + PKCE: verify state, exchange code + verifier, link user, issue session
export async function handleGithubCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieHeader = request.headers.get("Cookie");
  const expectedState = parseCookie(cookieHeader, "oauth_state");
  const codeVerifier = parseCookie(cookieHeader, "oauth_verifier");

  if (!code || !state || !expectedState || state !== expectedState || !codeVerifier) {
    return Response.json({ error: "Invalid OAuth state or PKCE verifier" }, { status: 400 });
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: codeVerifier,
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    return Response.json({ error: "OAuth token exchange failed" }, { status: 502 });
  }

  const ghUser = (await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${tokenJson.access_token}`, "User-Agent": "RelayApp" },
  }).then((r) => r.json())) as { id: number; login: string; name?: string; email?: string };

  const providerAccountId = String(ghUser.id);
  const existing = await env.DB.prepare(
    "SELECT user_id FROM oauth_accounts WHERE provider = 'github' AND provider_account_id = ?"
  )
    .bind(providerAccountId)
    .first<{ user_id: string }>();

  let userId = existing?.user_id;
  if (!userId) {
    userId = crypto.randomUUID();
    const handle = ghUser.login.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 24) || `user_${userId.slice(0, 6)}`;
    const email = ghUser.email || `${handle}@users.noreply.github.com`;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO users (id, email, handle) VALUES (?, ?, ?)").bind(userId, email, handle),
      env.DB.prepare("INSERT INTO profiles (user_id, display_name) VALUES (?, ?)").bind(userId, ghUser.name || ghUser.login),
      env.DB.prepare("INSERT INTO oauth_accounts (id, user_id, provider, provider_account_id) VALUES (?, ?, 'github', ?)")
        .bind(crypto.randomUUID(), userId, providerAccountId),
    ]);
  }

  const secure = url.protocol === "https:";
  const sessionCookie = await createSessionCookie(env.DB, userId, secure);
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", sessionCookie);
  headers.append("Set-Cookie", "oauth_state=; HttpOnly; Path=/; Max-Age=0");
  headers.append("Set-Cookie", "oauth_verifier=; HttpOnly; Path=/; Max-Age=0");
  return new Response(null, { status: 302, headers });
}
