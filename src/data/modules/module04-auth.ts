import type { CurriculumModule } from "../types";

export const module04: CurriculumModule = {
  id: "mod-04",
  number: 4,
  title: "Authentication: Sessions, OAuth 2.0 PKCE & Passkeys",
  shortTitle: "Auth & Security",
  description:
    "Secure Relay user accounts with SHA-256 hashed session cookies, OAuth 2.0 Authorization Code flow with PKCE, and passwordless WebAuthn passkeys.",
  accent: "amber",
  icon: "ShieldCheck",
  lessons: [
    {
      id: "l-4-1",
      slug: "sessions-cookies-csrf",
      moduleId: "mod-04",
      number: "4.1",
      title: "Session Tokens, Cookie Flags & CSRF Defense",
      subtitle:
        "Implement Relay's opaque hashed session cookies while understanding XSS, CSRF, and every security cookie attribute.",
      durationMinutes: 13,
      difficulty: "Intermediate",
      relayFeatures: ["accounts"],
      stackDimensions: [],
      walkthrough: {
        previousRecap:
          "In Module 3 we built Relay's router, message REST endpoint, and real-time Durable Object WebSocket room—now we replace the placeholder auth check with real sessions.",
        buildGoal:
          "Create `backend/src/server/auth/sessions.ts` to mint cryptographically random opaque session tokens, hash them with SHA-256 before storing in SQLite, and resolve cookies on every API request.",
        milestoneAfter:
          "Relay's auth middleware can issue, verify, and revoke 14-day sessions safely without ever storing raw tokens in the database.",
        createdFiles: [
          { path: "backend/src/server/auth/sessions.ts", note: "Creates SHA-256 hashed session rows and parses HttpOnly cookies." },
        ],
        modifiedFiles: [
          { path: "backend/src/server/{routerFile}", note: "Wires resolveSessionUser() into the request pipeline." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "hashed-sessions",
          heading: "Opaque Tokens, Cookie Security Flags & XSS vs. CSRF",
          paragraphs: [
            "Relay uses **opaque session tokens** (32 random bytes that mean nothing by themselves) rather than stateless JWTs, so signing out or revoking a compromised device takes effect immediately by deleting one row in SQLite. Treat raw tokens like passwords: send the raw token *only* inside a browser cookie, and store *only* its **`SHA-256` hash** in the `sessions` table so a database backup leak cannot hijack active users.",
            "Two classic web attacks target cookies: **XSS (Cross-Site Scripting)** injects malicious JavaScript into your page to read cookies or localStorage, while **CSRF (Cross-Site Request Forgery)** tricks a victim's browser into submitting a hidden form from `evil.com` to `relay.app`, relying on the browser sending cookies automatically. Three cookie flags neutralize both:",
          ],
          bullets: [
            "**`HttpOnly`** — hides the cookie from `document.cookie`, preventing XSS scripts from stealing the session token.",
            "**`Secure`** — instructs the browser to transmit the cookie strictly over encrypted HTTPS connections.",
            "**`SameSite=Lax`** — stops third-party sites from attaching your session cookie on cross-site `POST`/`DELETE` requests (strong built-in CSRF protection) while still allowing normal link clicks.",
          ],
        },
        {
          type: "code",
          title: "Step 1: Implement Hashed Session Creation & Verification",
          filename: "backend/src/server/auth/sessions.ts",
          language: "typescript",
          code: `// Reuse our portable Web Crypto SHA-256 helper from Lesson 1.3
import { sha256Hex } from "../runtime";

const SESSION_COOKIE = "relay_session";
const SESSION_TTL_SEC = 60 * 60 * 24 * 14; // 14-day sliding expiration window

// Mint a fresh random token, persist ONLY its hash in SQLite, and return the Set-Cookie header
export async function createSessionCookie(db: D1Database, userId: string): Promise<string> {
  // 1) Generate 256 bits (32 bytes) of cryptographically secure randomness
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);

  // 2) Encode bytes as URL-safe Base64 (replaces + and / and strips trailing =)
  const rawToken = btoa(String.fromCharCode(...bytes))
    .replace(/\\+/g, "-")
    .replace(/\\//g, "_")
    .replace(/=+$/, "");

  // 3) Hash the raw token before storing it in the database
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000).toISOString();

  await db
    .prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expiresAt)
    .run();

  // 4) Lock down the cookie with HttpOnly (no JS access), Secure (HTTPS only), and SameSite=Lax (CSRF guard)
  return \`\${SESSION_COOKIE}=\${rawToken}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=\${SESSION_TTL_SEC}\`;
}

// Called by auth middleware on every incoming request to look up the signed-in userId
export async function resolveSessionUser(db: D1Database, request: Request): Promise<string | null> {
  const cookieHeader = request.headers.get("Cookie") ?? "";
  // Extract the raw token value from the Cookie header (returns undefined if missing)
  const token = cookieHeader.match(/relay_session=([^;]+)/)?.[1];
  if (!token) return null;

  // Hash the incoming cookie and query the indexed token_hash column
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare("SELECT user_id, expires_at FROM sessions WHERE token_hash = ?")
    .bind(tokenHash)
    .first<{ user_id: string; expires_at: string }>();

  // Reject unknown or expired sessions cleanly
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
      subtitle:
        "Add GitHub and Google sign-in to Relay with PKCE (`code_verifier`, `S256` `code_challenge`), `state` CSRF checks, and multi-provider account linking.",
      durationMinutes: 16,
      difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles"],
      stackDimensions: ["backend"],
      walkthrough: {
        previousRecap:
          "In Lesson 4.1 we built `sessions.ts` so Relay can issue and validate secure session cookies.",
        buildGoal:
          "Create `backend/src/server/auth/oauth{backendSuffix}` to handle the OAuth 2.0 + PKCE callback, verify `state`, exchange the authorization code, link the provider row in `oauth_accounts`, and set a Relay session cookie.",
        milestoneAfter:
          "Users can sign into Relay with GitHub or Google and link multiple providers to one Relay account.",
        createdFiles: [
          { path: "backend/src/server/auth/oauth{backendSuffix}", note: "OAuth 2.0 + PKCE callback verification, token exchange, and account linking." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "pkce-overview",
          heading: "How OAuth 2.0 + PKCE & Account Linking Work",
          paragraphs: [
            "**OAuth 2.0** lets users sign into Relay via a trusted identity provider (GitHub or Google) without creating another password. Rather than sending an access token straight in the browser URL (where logs or extensions can steal it), the **Authorization Code Flow** sends a short-lived one-time `code` that Relay's backend exchanges server-to-server.",
            "**PKCE (Proof Key for Code Exchange)** adds cryptographic binding to that code: before redirecting to GitHub, Relay generates a random secret **`code_verifier`** (kept in an `HttpOnly` cookie) and sends only its SHA-256 hash (**`code_challenge`** with method **`S256`**) in the redirect URL. When Relay exchanges the `code` on callback, it supplies the original `code_verifier`—proving the exact same server that started the login is finishing it.",
            "Finally, Relay stores provider identities in a dedicated **`oauth_accounts`** table (`provider`, `provider_account_id`, `user_id`) instead of columns on `users`. That 1-to-many design lets one person link both GitHub *and* Google *and* a Passkey to the exact same Relay account.",
          ],
        },
        {
          type: "diagram",
          diagramId: "oauth-pkce",
          title: "OAuth 2.0 + PKCE Redirect & Token Exchange",
          caption:
            "Click any step to inspect the security invariant enforced during the handshake.",
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Handle the OAuth Callback & Mint a Relay Session",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)",
              language: "typescript",
              filename: "backend/src/server/auth/oauth.ts",
              code: `// Handles GET /auth/github/callback?code=...&state=... after the user approves login on GitHub
export async function handleGithubCallback(request: Request, env: Env): Promise<Response> {
  // 1) Read the one-time authorization \`code\` and anti-CSRF \`state\` from the redirect URL
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // 2) Read the expected \`state\` and secret PKCE \`code_verifier\` from HttpOnly cookies set at step 1
  const cookies = request.headers.get("Cookie") ?? "";
  const expectedState = cookies.match(/oauth_state=([^;]+)/)?.[1];
  const codeVerifier = cookies.match(/oauth_verifier=([^;]+)/)?.[1];

  // Abort if state doesn't match (blocks login CSRF) or if PKCE verifier is missing
  if (!code || !state || !expectedState || state !== expectedState || !codeVerifier) {
    return Response.json({ error: "Invalid OAuth state or PKCE verifier" }, { status: 400 });
  }

  // 3) Exchange the one-time code + PKCE verifier server-to-server for a GitHub access token
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET, // Stored as an encrypted Worker secret
      code,
      code_verifier: codeVerifier,             // GitHub hashes this and checks against code_challenge
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    return Response.json({ error: "Token exchange failed" }, { status: 502 });
  }

  // 4) Fetch the verified GitHub user profile using the newly issued Bearer token
  const ghUser = (await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json())) as { id: number; login: string; name?: string };

  // 5) Upsert into users + oauth_accounts, then issue a Relay session cookie (from Lesson 4.1)
  const userId = await upsertOAuthUser(env.DB, "github", String(ghUser.id), ghUser.login, ghUser.name);
  const cookie = await createSessionCookie(env.DB, userId);

  // 6) Redirect back into the Relay app with the authenticated session cookie attached
  return new Response(null, {
    status: 302,
    headers: { Location: "/", "Set-Cookie": cookie },
  });
}`,
            },
            express: {
              label: "Express 5",
              language: "typescript",
              filename: "backend/src/server/auth/oauth.express.ts",
              code: `import { Router } from "express";

export const oauthRouter = Router();

// Handles GET /auth/github/callback after GitHub redirects the browser back to Relay
// Prerequisite in app.express.ts: mount \`app.use(cookieParser())\` from the \`cookie-parser\` package
oauthRouter.get("/auth/github/callback", async (req, res) => {
  // 1) Read query parameters and HttpOnly cookies populated by cookie-parser
  const { code, state } = req.query as { code?: string; state?: string };
  const expectedState = req.cookies?.oauth_state as string | undefined;
  const codeVerifier = req.cookies?.oauth_verifier as string | undefined;

  // Reject mismatched state (CSRF guard) or missing PKCE verifier
  if (!code || !state || state !== expectedState || !codeVerifier) {
    res.status(400).json({ error: "Invalid OAuth state or PKCE verifier" });
    return;
  }

  // 2) Exchange code + secret code_verifier for an access token directly from the backend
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

  // 3) Retrieve GitHub profile identity to link or create the Relay user account
  const ghUser = await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json());

  // 4) Upsert user + oauth_accounts row, mint hashed session cookie, and clear temporary OAuth cookies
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
      subtitle:
        "Add phishing-resistant hardware authentication using asymmetric public-key cryptography, WebAuthn ceremonies, origin binding, and sign counters.",
      durationMinutes: 16,
      difficulty: "Advanced",
      relayFeatures: ["accounts"],
      stackDimensions: [],
      embeddedLab: "auth-ceremony",
      walkthrough: {
        previousRecap:
          "In Lesson 4.2 we enabled GitHub/Google sign-in with OAuth 2.0 PKCE.",
        buildGoal:
          "Create `backend/src/server/auth/passkeys.ts` to verify cryptographic WebAuthn passkey assertions against the stored public key and update monotonic sign counters.",
        milestoneAfter:
          "Relay's complete authentication subsystem (Sessions + OAuth PKCE + Passkeys) is finished—next, Module 5 builds the reactive frontend UI.",
        createdFiles: [
          { path: "backend/src/server/auth/passkeys.ts", note: "Verifies WebAuthn ECDSA P-256 passkey assertions and monotonic sign counters." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "passkeys-intro",
          heading: "Public-Key Cryptography, Two Ceremonies & Origin Binding",
          paragraphs: [
            "Passwords are *shared secrets* sent over the network on every login. Passkeys use **asymmetric (public-key) cryptography**: your device generates a linked **private key** (locked inside Touch ID, Face ID, Windows Hello, or a YubiKey—never exported) and **public key** (stored safely in Relay's `passkeys` SQL table). Only the private key can sign a challenge, and anyone with the public key can verify that signature.",
            "WebAuthn has two ceremonies: (1) **Registration** (`navigator.credentials.create()`) generates the keypair and sends the public key to Relay, and (2) **Authentication** (`navigator.credentials.get()`) signs a fresh 32-byte server challenge to prove possession of the private key.",
            "Every signature includes the exact **Relying Party ID (`rpId`)** and browser **origin** (e.g., `https://relay.app`) signed by the browser itself—so even if a user accidentally visits `https://re1ay.app`, the authenticator refuses to match or sign for that phishing domain. Hardware keys also increment a monotonic **`sign_counter`** on every login; if the counter fails to advance, Relay can flag a potentially cloned device.",
          ],
        },
        {
          type: "diagram",
          diagramId: "passkey-flow",
          title: "WebAuthn Registration & Assertion Ceremonies",
          caption:
            "Try generating real ECDSA P-256 keys and signed assertions in the interactive Auth Ceremony Lab below.",
        },
        {
          type: "code",
          title: "Step 1: Verify Passkey Assertions & Update Sign Counters",
          filename: "backend/src/server/auth/passkeys.ts",
          language: "typescript",
          code: `// @simplewebauthn/server handles COSE public-key decoding and WebAuthn signature verification
import { verifyAuthenticationResponse } from "@simplewebauthn/server";

export async function verifyPasskeyLogin(
  db: D1Database,
  expectedChallenge: string,                 // One-time random challenge stored in user's session
  responseBody: AuthenticationResponseJSON,  // Signed assertion returned by navigator.credentials.get()
  rpID: string,                              // Domain scope, e.g. "relay.app" (phishing protection)
  origin: string                             // Exact HTTPS origin, e.g. "https://relay.app"
) {
  // 1) Look up the stored public key and last known sign_counter by credential ID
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

  // 2) Cryptographically verify the signature, challenge match, rpID, and exact browser origin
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

  // 3) Persist the updated monotonic counter so cloned hardware authenticators are caught
  const nextCounter = verification.authenticationInfo.newCounter;
  await db
    .prepare("UPDATE passkeys SET sign_counter = ? WHERE credential_id = ?")
    .bind(nextCounter, passkey.credential_id)
    .run();

  // 4) Return the verified user_id so the route handler can call createSessionCookie()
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
