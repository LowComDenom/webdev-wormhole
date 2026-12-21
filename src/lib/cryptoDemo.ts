export const toBase64Url = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export function randomToken(byteLen = 32): string {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(byteLen)));
}

export async function sha256Base64Url(input: string): Promise<string> {
  return toBase64Url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input))));
}

export async function generatePkceBundle() {
  const state = randomToken(16), codeVerifier = randomToken(32);
  return { state, codeVerifier, codeChallenge: await sha256Base64Url(codeVerifier), challengeMethod: "S256" as const };
}

export interface PasskeySimResult { credentialId: string; publicKeyJwk: JsonWebKey; privateKey: CryptoKey; publicKey: CryptoKey }

export async function generateSimulatedPasskey(): Promise<PasskeySimResult> {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  return { credentialId: randomToken(20), publicKeyJwk: await crypto.subtle.exportKey("jwk", kp.publicKey), privateKey: kp.privateKey, publicKey: kp.publicKey };
}

export async function signPasskeyChallenge(privateKey: CryptoKey, challenge: string): Promise<string> {
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, privateKey, new TextEncoder().encode(challenge));
  return toBase64Url(new Uint8Array(sig));
}

export async function verifyPasskeyAssertion(publicKey: CryptoKey, challenge: string, sigB64Url: string): Promise<boolean> {
  const b64 = sigB64Url.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64 + "=".repeat((4 - (b64.length % 4)) % 4));
  const sigBytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, publicKey, sigBytes, new TextEncoder().encode(challenge));
}
