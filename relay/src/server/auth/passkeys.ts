import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import type { Env } from "../../env";
import { fromBase64Url, parseCookie, toBase64Url } from "../runtime";
import { createSessionCookie } from "./sessions";

// Generates a WebAuthn registration challenge for an authenticated user
export async function startPasskeyRegistration(request: Request, env: Env, userId: string): Promise<Response> {
  const user = await env.DB.prepare("SELECT handle FROM users WHERE id = ?")
    .bind(userId)
    .first<{ handle: string }>();
  if (!user) return Response.json({ error: "User not found" }, { status: 404 });

  const options = await generateRegistrationOptions({
    rpName: "Relay Messaging",
    rpID: env.RP_ID,
    userName: user.handle,
    attestationType: "none",
  });

  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json(options, {
    headers: {
      "Set-Cookie": `webauthn_challenge=${options.challenge}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=300`,
    },
  });
}

// Verifies navigator.credentials.create() output and stores the public key in SQLite
export async function finishPasskeyRegistration(request: Request, env: Env, userId: string): Promise<Response> {
  const expectedChallenge = parseCookie(request.headers.get("Cookie"), "webauthn_challenge");
  if (!expectedChallenge) return Response.json({ error: "Missing WebAuthn challenge" }, { status: 400 });

  const body = (await request.json()) as { response: RegistrationResponseJSON; deviceLabel?: string };
  const verification = await verifyRegistrationResponse({
    response: body.response,
    expectedChallenge,
    expectedOrigin: env.APP_ORIGIN,
    expectedRPID: env.RP_ID,
  });

  if (!verification.verified || !verification.registrationInfo) {
    return Response.json({ error: "Passkey registration verification failed" }, { status: 400 });
  }

  const { credential } = verification.registrationInfo;
  await env.DB.prepare(
    "INSERT INTO passkeys (credential_id, user_id, device_label, public_key_cose, sign_counter) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(
      credential.id,
      userId,
      body.deviceLabel || "Device Passkey",
      toBase64Url(credential.publicKey),
      credential.counter
    )
    .run();

  return Response.json({ ok: true, credentialId: credential.id }, { status: 201 });
}

// Generates a one-time challenge for passwordless passkey sign-in
export async function startPasskeyLogin(request: Request, env: Env): Promise<Response> {
  const options = await generateAuthenticationOptions({ rpID: env.RP_ID });
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return Response.json(options, {
    headers: {
      "Set-Cookie": `webauthn_challenge=${options.challenge}; HttpOnly${secure}; SameSite=Lax; Path=/; Max-Age=300`,
    },
  });
}

// Verifies navigator.credentials.get() signature + updates sign_counter + issues session cookie
export async function finishPasskeyLogin(request: Request, env: Env): Promise<Response> {
  const expectedChallenge = parseCookie(request.headers.get("Cookie"), "webauthn_challenge");
  if (!expectedChallenge) return Response.json({ error: "Missing WebAuthn challenge" }, { status: 400 });

  const responseBody = (await request.json()) as AuthenticationResponseJSON;
  const passkey = await env.DB.prepare("SELECT * FROM passkeys WHERE credential_id = ?")
    .bind(responseBody.id)
    .first<{ credential_id: string; user_id: string; public_key_cose: string; sign_counter: number }>();

  if (!passkey) return Response.json({ error: "Unknown passkey credential" }, { status: 401 });

  const verification = await verifyAuthenticationResponse({
    response: responseBody,
    expectedChallenge,
    expectedOrigin: env.APP_ORIGIN,
    expectedRPID: env.RP_ID,
    credential: {
      id: passkey.credential_id,
      publicKey: fromBase64Url(passkey.public_key_cose),
      counter: passkey.sign_counter,
    },
  });

  if (!verification.verified) return Response.json({ error: "Invalid passkey signature" }, { status: 401 });

  await env.DB.prepare("UPDATE passkeys SET sign_counter = ? WHERE credential_id = ?")
    .bind(verification.authenticationInfo.newCounter, passkey.credential_id)
    .run();

  const secure = new URL(request.url).protocol === "https:";
  const cookie = await createSessionCookie(env.DB, passkey.user_id, secure);
  return Response.json({ ok: true, userId: passkey.user_id }, { headers: { "Set-Cookie": cookie } });
}
