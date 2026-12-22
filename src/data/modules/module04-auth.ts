import type { CurriculumModule } from "../types";
import sessionsRaw from "../../../relay/backend/src/server/auth/sessions.ts?raw";
import { codeBlock, diagram, file, prose, quiz } from "./dsl";

export const module04: CurriculumModule = {
  id: "mod-04", number: 4, title: "Authentication: Sessions, OAuth 2.0 PKCE & Passkeys", shortTitle: "Auth & Security",
  description: "Secure Relay user accounts with SHA-256 hashed session cookies, OAuth 2.0 Authorization Code flow with PKCE, and passwordless WebAuthn passkeys.",
  accent: "amber", icon: "ShieldCheck",
  lessons: [
    {
      id: "l-4-1", slug: "sessions-cookies-csrf", moduleId: "mod-04", number: "4.1",
      title: "Session Tokens, Cookie Flags & CSRF Defense",
      subtitle: "Implement Relay's opaque hashed session cookies while understanding XSS, CSRF, and security cookie attributes.",
      durationMinutes: 12, difficulty: "Intermediate",
      relayFeatures: ["accounts"], stackDimensions: [],
      walkthrough: {
        previousRecap: "In Module 3 we built Relay's router, message REST endpoints, Durable Object WebSocket room, and automated `curl` test scripts.",
        buildGoal: "Create `backend/src/server/auth/sessions.ts` to mint random opaque session tokens, store only their SHA-256 hash in SQLite, and resolve cookies per request.",
        milestoneAfter: "Relay issues, verifies, and revokes 14-day sessions safely without ever storing raw tokens in the database.",
        createdFiles: [file("backend/src/server/auth/sessions.ts", "Creates SHA-256 hashed session rows and parses HttpOnly cookies.")],
        modifiedFiles: [file("backend/src/server/{routerFile}", "Wires resolveSessionUser() into the request pipeline.")],
      },
      sections: [
        prose("hashed-sessions", "Sessions, Cookies, Hashing & XSS vs. CSRF", [
          "Because HTTP is stateless (every request arrives independently), web apps use a **session**—a random identifier stored in a **cookie** (a small header the browser saves and automatically attaches to future requests)—to remember who is logged in.",
          "Relay mints **opaque session tokens** (32 random bytes) so revoking a compromised device takes effect immediately by deleting one SQLite row. We send the raw token *only* in the cookie and store *only* its **`SHA-256` cryptographic hash** (a one-way fingerprint that cannot be reversed back to the token) in `sessions` so a database leak cannot hijack active users.",
          "Two classic browser attacks target cookies and tokens: **XSS (Cross-Site Scripting)** injects malicious JavaScript into your page to steal readable secrets, while **CSRF (Cross-Site Request Forgery)** tricks a victim's browser into sending an authenticated cross-site request. Three cookie flags neutralize both:",
        ], [
          "**`HttpOnly`** — hides the cookie from `document.cookie` (XSS protection).",
          "**`Secure`** — transmits the cookie strictly over encrypted HTTPS.",
          "**`SameSite=Lax`** — blocks cross-site `POST`/`DELETE` cookies (CSRF defense) while preserving normal link navigation.",
        ]),
        codeBlock("Step 1: Implement Hashed Session Creation & Verification", "backend/src/server/auth/sessions.ts", "typescript", sessionsRaw.trim()),
      ],
      quiz: [
        quiz("Why store only the SHA-256 hash of a session token in the database?", ["Raw tokens are too large for SQLite TEXT columns", "A read-only leak of the sessions table will not expose usable session cookies", "SHA-256 makes cookies work over HTTP without TLS", "Browsers require hashed cookies for SameSite=Lax"], 1, "Hashing high-entropy opaque tokens prevents anyone with database read access from replaying active user sessions."),
        quiz("Which pair of cookie attributes defends against JavaScript cookie theft (XSS) and cross-site form submission attacks (CSRF)?", ["`Path=/` and `Max-Age=60`", "`HttpOnly` (hides cookies from `document.cookie`) and `SameSite=Lax` (blocks cross-site mutating cookies)", "`Domain=*` and `Expires=0`", "`Content-Type` and `Accept-Ranges`"], 1, "`HttpOnly` prevents injected scripts from reading the session token, while `SameSite=Lax` stops cross-site POST/DELETE requests from carrying the cookie."),
        quiz("Why does Relay use opaque database-backed session tokens instead of stateless non-revocable tokens?", ["Because browsers reject stateless cookies", "Deleting one row in the `sessions` table revokes a lost or compromised device immediately", "Opaque tokens do not require HTTPS", "Databases cannot store timestamps"], 1, "Checking a hashed token against `sessions` lets logout and emergency revocation take effect instantaneously."),
      ],
    },
    {
      id: "l-4-2", slug: "oauth-pkce-flow", moduleId: "mod-04", number: "4.2",
      title: "OAuth 2.0 Authorization Code Flow with PKCE",
      subtitle: "Add GitHub and Google sign-in to Relay with PKCE (`code_verifier`, `S256` `code_challenge`), `state` CSRF checks, and multi-provider account linking.",
      durationMinutes: 15, difficulty: "Intermediate",
      relayFeatures: ["accounts", "profiles"], stackDimensions: ["backend"],
      walkthrough: {
        previousRecap: "In Lesson 4.1 we built `sessions.ts` to issue and validate hashed session cookies.",
        buildGoal: "Create `backend/src/server/auth/oauth{backendSuffix}` to verify `state`, exchange the OAuth code with PKCE, link `oauth_accounts`, and set a Relay session cookie.",
        milestoneAfter: "Users can sign into Relay with GitHub or Google and link multiple providers to one account.",
        createdFiles: [file("backend/src/server/auth/oauth{backendSuffix}", "OAuth 2.0 + PKCE callback verification, token exchange, and account linking.")],
      },
      sections: [
        prose("pkce-overview", "How OAuth 2.0 + PKCE & Account Linking Work", [
          "**OAuth 2.0 (Open Authorization)** lets users sign in via a trusted identity provider (GitHub or Google) without ever handing Relay their password. In the **Authorization Code Flow**, the provider redirects back with a short-lived one-time `code` that Relay's backend exchanges server-to-server for user identity.",
          "**PKCE (Proof Key for Code Exchange)** prevents stolen authorization codes from being misused: Relay saves a random **`code_verifier`** in an `HttpOnly` cookie, sends only its SHA-256 **`code_challenge`** (`S256`) on redirect, and proves possession of `code_verifier` during token exchange. Storing provider IDs in a dedicated **`oauth_accounts`** table lets one person link GitHub, Google, and a Passkey to the same Relay account.",
        ]),
        diagram("oauth-pkce", "OAuth 2.0 + PKCE Redirect & Token Exchange", "Click any step to inspect the security invariant enforced during the handshake."),
        {
          type: "adaptiveCode", title: "Step 1: Handle the OAuth Callback & Mint a Relay Session", dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Web Standard)", language: "typescript", filename: "backend/src/server/auth/oauth.ts",
              code: `// Handles GET /api/auth/github/callback?code=...&state=...
export async function handleGithubCallback(request: Request, env: Env): Promise<Response> {
  // 1) Read one-time authorization code & anti-CSRF state returned in the callback URL
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  // 2) Read the original state & PKCE code_verifier saved in HttpOnly cookies before redirect
  const cookies = request.headers.get("Cookie") ?? "";
  const expectedState = cookies.match(/oauth_state=([^;]+)/)?.[1];
  const codeVerifier = cookies.match(/oauth_verifier=([^;]+)/)?.[1];

  // Reject login CSRF or tampered redirects immediately if state or verifier does not match
  if (!code || !state || state !== expectedState || !codeVerifier) {
    return Response.json({ error: "Invalid state/PKCE" }, { status: 400 });
  }

  // 3) Server-to-server code exchange: proves we hold both client_secret and PKCE code_verifier
  const tokenJson = (await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: codeVerifier,
    }),
  }).then((r) => r.json())) as { access_token?: string };
  if (!tokenJson.access_token) return Response.json({ error: "Token exchange failed" }, { status: 502 });

  // 4) Fetch the verified GitHub identity and link/upsert it in Relay's oauth_accounts table
  const gh = (await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json())) as { id: number; login: string; name?: string };
  const userId = await upsertOAuthUser(env.DB, "github", String(gh.id), gh.login, gh.name);

  // 5) Mint our hashed Relay session cookie and expire the single-use OAuth handshake cookies
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", await createSessionCookie(env.DB, userId));
  headers.append("Set-Cookie", "oauth_state=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
  headers.append("Set-Cookie", "oauth_verifier=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0");
  return new Response(null, { status: 302, headers });
}`,
            },
            express: {
              label: "Express 5", language: "typescript", filename: "backend/src/server/auth/oauth.express.ts",
              code: `import { Router } from "express";
export const oauthRouter = Router();

// Prerequisite in app.express.ts: mount \`app.use(cookieParser())\` from \`cookie-parser\`
oauthRouter.get("/auth/github/callback", async (req, res) => {
  // 1) Extract callback query params and compare state against the HttpOnly cookie (CSRF guard)
  const { code, state } = req.query as { code?: string; state?: string };
  const { oauth_state: expectedState, oauth_verifier: codeVerifier } = req.cookies ?? {};
  if (!code || !state || state !== expectedState || !codeVerifier) {
    res.status(400).json({ error: "Invalid state/PKCE" });
    return;
  }

  // 2) Exchange the short-lived code + PKCE verifier server-to-server for an access token
  const tokenJson = (await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: process.env.GITHUB_CLIENT_ID,
      client_secret: process.env.GITHUB_CLIENT_SECRET,
      code,
      code_verifier: codeVerifier,
    }),
  }).then((r) => r.json())) as { access_token?: string };
  if (!tokenJson.access_token) {
    res.status(502).json({ error: "Token exchange failed" });
    return;
  }

  // 3) Fetch the GitHub profile and link/create the corresponding Relay user account
  const gh = await fetch("https://api.github.com/user", {
    headers: { Authorization: \`Bearer \${tokenJson.access_token}\`, "User-Agent": "RelayApp" },
  }).then((r) => r.json());
  const userId = await upsertOAuthUser(db, "github", String(gh.id), gh.login, gh.name);

  // 4) Clear temporary handshake cookies, set the hashed Relay session cookie, and redirect home
  res
    .clearCookie("oauth_state")
    .clearCookie("oauth_verifier")
    .setHeader("Set-Cookie", await createSessionCookie(db, userId))
    .redirect(302, "/");
});`,
            },
          },
        },
      ],
      quiz: [
        quiz("What attack does comparing the callback `state` parameter against a cookie prevent?", ["Cross-Site Request Forgery (login CSRF)", "DNS spoofing", "Large audio uploads", "Missing database indexes"], 0, "Binding a random `state` nonce to the browser prevents an attacker from tricking a victim into logging into the attacker's OAuth account."),
        quiz("How does **PKCE (Proof Key for Code Exchange)** protect an intercepted OAuth authorization `code`?", ["It encrypts the user's GitHub password in `localStorage`", "Relay sends only the SHA-256 `code_challenge` on redirect, so an attacker who steals `code` still cannot exchange it without the secret `code_verifier` stored in the caller's `HttpOnly` cookie", "It skips verifying the callback URL", "It disables HTTPS redirects"], 1, "PKCE cryptographically binds the token exchange to the exact client/server session that initiated the OAuth redirect."),
        quiz("Why store GitHub and Google identities in a dedicated `oauth_accounts` table referencing `users(id)`?", ["So one Relay user can link multiple sign-in providers (GitHub, Google, Passkeys) to the same account cleanly", "Because `users` cannot store email addresses", "To force users to create a new account per provider", "Because OAuth tokens must be public"], 0, "A 1-to-many `oauth_accounts` table decouples external provider IDs from Relay's internal `users.id`."),
      ],
    },
    {
      id: "l-4-3", slug: "passkeys-webauthn", moduleId: "mod-04", number: "4.3",
      title: "Passwordless Passkeys (WebAuthn / FIDO2)",
      subtitle: "Add phishing-resistant hardware authentication using asymmetric cryptography, WebAuthn ceremonies, origin binding, and sign counters.",
      durationMinutes: 16, difficulty: "Advanced",
      relayFeatures: ["accounts"], stackDimensions: [], embeddedLab: "auth-ceremony",
      walkthrough: {
        previousRecap: "In Lesson 4.2 we enabled GitHub/Google sign-in with OAuth 2.0 PKCE.",
        buildGoal: "Create `backend/src/server/auth/passkeys.ts` to verify WebAuthn passkey assertions against stored public keys and update monotonic sign counters.",
        milestoneAfter: "Relay's auth subsystem (Sessions + OAuth PKCE + Passkeys) is complete—next, Module 5 builds the UI.",
        createdFiles: [file("backend/src/server/auth/passkeys.ts", "Verifies WebAuthn ECDSA P-256 passkey assertions and monotonic sign counters.")],
      },
      sections: [
        prose("passkeys-intro", "WebAuthn, Public-Key Cryptography & Origin Binding", [
          "**Passkeys** are passwordless logins built on **WebAuthn (Web Authentication API)** and **FIDO2**. They use **asymmetric (public-key) cryptography**: your device generates a linked key pair where the **private key** stays locked inside hardware (Touch ID, Face ID, Windows Hello, or YubiKey) to sign logins, while Relay stores *only* the **public key** in its `passkeys` SQL table to verify signatures.",
          "Sign-in uses a **challenge-response** ceremony so captured requests cannot be replayed: **Registration** (`navigator.credentials.create()`) stores the public key, and **Authentication** (`navigator.credentials.get()`) signs a random one-time server challenge. Every signature binds the exact **Relying Party ID (`rpId`)** and HTTPS **origin** (blocking phishing domains like `re1ay.app`), and hardware keys increment a monotonic **`sign_counter`** to flag cloned devices.",
        ]),
        diagram("passkey-flow", "WebAuthn Registration & Assertion Ceremonies", "Try generating real ECDSA P-256 keys and signed assertions in the Auth Ceremony Lab below."),
        codeBlock("Step 1: Verify Passkey Assertions & Update Sign Counters", "backend/src/server/auth/passkeys.ts", "typescript", `import { verifyAuthenticationResponse } from "@simplewebauthn/server";

// Verify a signed WebAuthn passkey assertion against the stored public key, rpID, origin, and challenge
export async function verifyPasskeyLogin(
  db: D1Database,
  expectedChallenge: string,
  response: AuthenticationResponseJSON,
  rpID: string,
  origin: string
) {
  // 1) Look up the registered passkey record by its unique base64url credential_id
  const pk = await db
    .prepare("SELECT * FROM passkeys WHERE credential_id = ?")
    .bind(response.id)
    .first<{ credential_id: string; user_id: string; public_key_cose: string; sign_counter: number }>();
  if (!pk) throw new Error("Unknown passkey credential");

  // 2) Cryptographically verify the signature, one-time challenge, exact HTTPS origin, and rpID
  const v = await verifyAuthenticationResponse({
    response,
    expectedChallenge,
    expectedOrigin: origin, // Defends against phishing lookalike domains (e.g. re1ay.app)
    expectedRPID: rpID,
    credential: {
      id: pk.credential_id,
      publicKey: base64UrlToBytes(pk.public_key_cose), // Only the public key is ever stored server-side
      counter: pk.sign_counter,                         // Must stay monotonic to detect cloned hardware keys
    },
  });
  if (!v.verified) throw new Error("Invalid passkey signature");

  // 3) Persist the incremented hardware sign_counter before minting a Relay session
  await db
    .prepare("UPDATE passkeys SET sign_counter = ? WHERE credential_id = ?")
    .bind(v.authenticationInfo.newCounter, pk.credential_id)
    .run();
  return pk.user_id;
}`),
      ],
      quiz: [
        quiz("Which key is stored inside Relay's `passkeys` SQL table?", ["The user's plaintext password", "The device's private signing key", "Only the public key, credential ID, and signature counter", "A screenshot of the user's fingerprint"], 2, "Private keys stay inside the device's secure enclave; the server only stores the public key needed to verify signatures."),
        quiz("Why are WebAuthn passkeys inherently resistant to phishing domains like `re1ay.app`?", ["Browsers block all CSS on lookalike domains", "The authenticator cryptographically signs the exact Relying Party ID (`rpId`) and HTTPS origin, so a credential registered on `relay.app` will never sign for `re1ay.app`", "Passkeys email a 6-digit SMS code every login", "The user manually types the domain name into SQLite"], 1, "Origin-bound asymmetric signatures prevent valid assertions from being generated or replayed on phishing domains."),
        quiz("Why does Relay check and update `sign_counter` on every hardware passkey authentication?", ["To limit how many messages a user can send per day", "A counter that fails to increase monotonically can indicate that a hardware authenticator was cloned", "To expire all OAuth cookies automatically", "Because SQLite requires an integer column on every table"], 1, "Comparing the incoming signature counter against the stored value helps detect cloned security keys."),
      ],
    },
  ],
};
