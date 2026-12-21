import type { CurriculumModule } from "../types";

export const module04: CurriculumModule = {
  id: "mod-04",
  number: 4,
  title: "Authentication: Sessions, OAuth 2.0 PKCE & Passkeys",
  shortTitle: "Auth & Security",
  description:
    "Implement rock-solid accounts using SHA-256 hashed session cookies, OAuth 2.0 Authorization Code flow with PKCE, and passwordless WebAuthn passkeys.",
  accent: "amber",
  icon: "ShieldCheck",
  lessons: [
    {
      id: "l-4-1",
      slug: "sessions-cookies-csrf",
      moduleId: "mod-04",
      number: "4.1",
      title: "Session Tokens, Cookie Flags & CSRF Defense",
      subtitle: "Hash tokens at rest, lock down cookies, and defend state-changing routes.",
      durationMinutes: 12,
      difficulty: "Intermediate",
      relayFeatures: ["accounts"],
      stackDimensions: [],
      sections: [
        {
          type: "prose",
          id: "hashed-sessions",
          heading: "Never Store Raw Session Tokens in SQLite",
          paragraphs: [
            "Treat session tokens like passwords. Generate 32 cryptographically random bytes, send the raw base64url token only inside an `HttpOnly; Secure; SameSite=Lax` cookie, and store only its `SHA-256` hash inside the `sessions` table. Even if a database backup leaks, attackers cannot impersonate users.",
          ],
          bullets: [
            "`HttpOnly` blocks `document.cookie` so XSS scripts cannot steal sessions.",
            "`Secure` ensures cookies only travel over HTTPS.",
            "`SameSite=Lax` blocks cross-site POST requests from attaching the session cookie automatically (strong baseline CSRF defense).",
          ],
        },
        {
          type: "code",
          title: "Creating & Verifying Hashed Sessions",
          filename: "src/server/auth/sessions.ts",
          language: "typescript",
          code: `import { sha256Hex } from "../runtime-basics";

const SESSION_COOKIE = "relay_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14 days

export async function createSessionCookie(db: D1Database, userId: string): Promise<string> {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const rawToken = btoa(String.fromCharCode(...bytes))
    .replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");

  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();

  await db
    .prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expiresAt)
    .run();

  return \`\${SESSION_COOKIE}=\${rawToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=\${SESSION_TTL_SEC}\`;
}

export async function resolveSessionUser(db: D1Database, request: Request): Promise<string | null> {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  const token = cookieHeader.match(/relay_session=([^;]+)/)?.[1];
  if (!token) return null;

  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string }>();

  if (!row || new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row.user_id;
}`,
        },
      ],
      quiz: [
        {
          question: "Why store only the SHA-256 hash of a session token in the database?",
          options: [
            "Raw tokens are too large for SQLite TEXT columns",
            "A read-only leak of the sessions table will not expose usable session cookies",
            "SHA-256 makes cookies work over HTTP without TLS",
            "Browsers require hashed cookies for SameSite=Lax",
          ],
          correctIndex: 1,
          explanation:
            "Hashing high-entropy opaque tokens prevents anyone with database read access from replaying active user sessions.",
        },
      ],
    },
    {
      id: "l-4-2",
      slug: "oauth-pkce-flow",
      moduleId: "mod-04",
      number: "4.2",
      title: "OAuth 2.0 Authorization Code Flow with PKCE",
      subtitle: "Link GitHub and Google identities securely using cryptographic challenges and state checks.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles"],
      stackDimensions: ["backend"],
      sections: [
        {
          type: "prose",
          id: "pkce-overview",
          heading: "Why PKCE Matters Even for Confidential Servers",
          paragraphs: [
            "Proof Key for Code Exchange (PKCE) prevents authorization code interception attacks. Before redirecting the user to GitHub or Google, your server generates a random `code_verifier`, hashes it with SHA-256 into `code_challenge`, and sends only the hash. On callback, the provider requires the original `code_verifier` before issuing an access token.",
          ],
        },
        {
          type: "diagram",
          diagramId: "oauth-pkce",
          title: "OAuth 2.0 + PKCE Redirect & Token Exchange",
          caption: "Click any step to inspect the security invariant enforced during the handshake.",
        },
        {
          type: "adaptiveCode",
          title: "OAuth Callback & Account Linking",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "src/server/auth/oauth.ts",
              code: `export async function handleGithubCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookies = request.headers.get("Cookie") ?? "";
  const expectedState = cookies.match(/oauth_state=([^;]+)/)?.[1];
  const codeVerifier = cookies.match(/oauth_verifier=([^;]+)/)?.[1];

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
    return Response.json({ error: "Token exchange failed" }, { status: 502 });
  }

  const ghUser = (await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json())) as { id: number; login: string; name?: string };

  const userId = await upsertOAuthUser(env.DB, "github", String(ghUser.id), ghUser.login, ghUser.name);
  const cookie = await createSessionCookie(env.DB, userId);

  return new Response(null, {
    status: 302,
    headers: { Location: "/", "Set-Cookie": cookie },
  });
}`,
            },
            express: {
              label: "Express 5",
              language: "typescript",
              filename: "src/server/auth/oauth.express.ts",
              code: `import { Router } from "express";

export const oauthRouter = Router();

oauthRouter.get("/auth/github/callback", async (req, res) => {
  const { code, state } = req.query as { code?: string; state?: string };
  const expectedState = req.cookies?.oauth_state as string | undefined;
  const codeVerifier = req.cookies?.oauth_verifier as string | undefined;

  if (!code || !state || state !== expectedState || !codeVerifier) {
    res.status(400).json({ error: "Invalid OAuth state or PKCE verifier" });
    return;
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: codeVerifier,
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    res.status(502).json({ error: "Token exchange failed" });
    return;
  }

  const ghUser = await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json());

  const userId = await upsertOAuthUser(db, "github", String(ghUser.id), ghUser.login, ghUser.name);
  const cookie = await createSessionCookie(db, userId);

  res.clearCookie("oauth_state").clearCookie("oauth_verifier");
  res.setHeader("Set-Cookie", cookie).redirect(302, "/");
});`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "What attack does comparing the callback `state` parameter against a cookie prevent?",
          options: [
            "Cross-Site Request Forgery (login CSRF)",
            "DNS spoofing",
            "Large audio uploads",
            "Missing database indexes",
          ],
          correctIndex: 0,
          explanation:
            "Binding a random `state` nonce to the user's browser prevents an attacker from tricking a victim into logging into the attacker's OAuth account.",
        },
      ],
    },
    {
      id: "l-4-3",
      slug: "passkeys-webauthn",
      moduleId: "mod-04",
      number: "4.3",
      title: "Passwordless Passkeys (WebAuthn / FIDO2)",
      subtitle: "Register and verify hardware-backed ECDSA P-256 public keys directly in the browser.",
      durationMinutes: 16,
      difficulty: "Advanced",
      relayFeatures: ["accounts"],
      stackDimensions: [],
      embeddedLab: "auth-ceremony",
      sections: [
        {
          type: "prose",
          id: "passkeys-intro",
          heading: "Why Passkeys Defeat Phishing",
          paragraphs: [
            "Passwords are shared secrets sent over the wire. Passkeys use asymmetric public-key cryptography: the private key never leaves the user's device enclave (Touch ID, Face ID, Windows Hello, YubiKey). The browser binds every signature directly to the exact page origin (`rpId`), so a phishing lookalike domain cannot replay a signature.",
          ],
        },
        {
          type: "diagram",
          diagramId: "passkey-flow",
          title: "WebAuthn Registration & Assertion Ceremonies",
          caption: "Try generating real ECDSA P-256 keys and signed assertions in the interactive Auth Ceremony Lab below.",
        },
        {
          type: "code",
          title: "Server-Side Passkey Verification & Sign Counter Check",
          filename: "src/server/auth/passkeys.ts",
          language: "typescript",
          code: `import { verifyAuthenticationResponse } from "@simplewebauthn/server";

export async function verifyPasskeyLogin(
  db: D1Database,
  expectedChallenge: string,
  responseBody: AuthenticationResponseJSON,
  rpID: string,
  origin: string
) {
  const passkey = await db
    .prepare("SELECT * FROM passkeys WHERE credential_id = ?")
    .bind(responseBody.id)
    .first<{
      credential_id: string;
      user_id: string;
      public_key_cose: string;
      sign_counter: number;
    }>();

  if (!passkey) throw new Error("Unknown passkey credential");

  const verification = await verifyAuthenticationResponse({
    response: responseBody,
    expectedChallenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential: {
      id: passkey.credential_id,
      publicKey: base64UrlToBytes(passkey.public_key_cose),
      counter: passkey.sign_counter,
    },
  });

  if (!verification.verified) throw new Error("Invalid passkey signature");

  // Detect cloned hardware authenticators via monotonic counter check
  const nextCounter = verification.authenticationInfo.newCounter;
  await db
    .prepare("UPDATE passkeys SET sign_counter = ? WHERE credential_id = ?")
    .bind(nextCounter, passkey.credential_id)
    .run();

  return passkey.user_id;
}`,
        },
      ],
      quiz: [
        {
          question: "Which key is stored inside Relay's `passkeys` SQL table?",
          options: [
            "The user's plaintext password",
            "The device's private signing key",
            "Only the public key, credential ID, and signature counter",
            "A screenshot of the user's fingerprint",
          ],
          correctIndex: 2,
          explanation:
            "Private keys stay inside the device's secure enclave. The server only stores the public key needed to verify cryptographic signatures.",
        },
      ],
    },
  ],
};
