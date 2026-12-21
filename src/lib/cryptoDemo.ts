/**
 * Real Web Crypto API helpers for the interactive OAuth 2.0 PKCE and Passkey (WebAuthn) labs.
 */

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function randomToken(byteLen = 32): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

export async function sha256Base64Url(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return toBase64Url(new Uint8Array(digest));
}

export async function generatePkceBundle() {
  const state = randomToken(16);
  const codeVerifier = randomToken(32);
  const codeChallenge = await sha256Base64Url(codeVerifier);
  return {
    state,
    codeVerifier,
    codeChallenge,
    challengeMethod: "S256" as const,
  };
}

export interface PasskeySimResult {
  credentialId: string;
  publicKeyJwk: JsonWebKey;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
}

export async function generateSimulatedPasskey(): Promise<PasskeySimResult> {
  const keyPair = await crypto.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    true,
    ["sign", "verify"]
  );
  const publicKeyJwk = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const credentialId = randomToken(20);
  return {
    credentialId,
    publicKeyJwk,
    privateKey: keyPair.privateKey,
    publicKey: keyPair.publicKey,
  };
}

export async function signPasskeyChallenge(
  privateKey: CryptoKey,
  challenge: string
): Promise<string> {
  const data = new TextEncoder().encode(challenge);
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, data);
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyPasskeyAssertion(
  publicKey: CryptoKey,
  challenge: string,
  signatureBase64Url: string
): Promise<boolean> {
  const base64 = signatureBase64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const sigBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) sigBytes[i] = binary.charCodeAt(i);
  const data = new TextEncoder().encode(challenge);
  return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, publicKey, sigBytes, data);
}
