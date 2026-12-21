import { useState } from "react";
import { CheckCircle2, KeyRound, ShieldCheck } from "lucide-react";
import { generatePkceBundle, generateSimulatedPasskey, randomToken, signPasskeyChallenge, verifyPasskeyAssertion, type PasskeySimResult } from "@/lib/cryptoDemo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LabFrame } from "./LabFrame";

export function AuthCeremonyLab() {
  const [pkce, setPkce] = useState<{ state: string; codeVerifier: string; codeChallenge: string } | null>(null);
  const [pkceVerified, setPkceVerified] = useState(false);
  const [passkey, setPasskey] = useState<PasskeySimResult | null>(null);
  const [challenge, setChallenge] = useState("");
  const [signature, setSignature] = useState("");
  const [verified, setVerified] = useState<boolean | null>(null);
  const [counter, setCounter] = useState(0);
  const [cryptoError, setCryptoError] = useState<string | null>(null);

  const runCrypto = async (fn: () => Promise<void>) => {
    try { setCryptoError(null); await fn(); } catch (err) { setCryptoError(err instanceof Error ? err.message : "Web Crypto API requires HTTPS or localhost."); }
  };

  const handleGeneratePkce = () => runCrypto(async () => { setPkce(await generatePkceBundle()); setPkceVerified(false); });
  const handleRegisterPasskey = () => runCrypto(async () => {
    setPasskey(await generateSimulatedPasskey()); setChallenge(""); setSignature(""); setVerified(null); setCounter(1);
  });
  const handleSign = () => runCrypto(async () => {
    if (!passkey) return;
    const ch = randomToken(24);
    setChallenge(ch); setSignature(await signPasskeyChallenge(passkey.privateKey, ch)); setVerified(null);
  });
  const handleVerify = () => runCrypto(async () => {
    if (!passkey || !challenge || !signature) return;
    const ok = await verifyPasskeyAssertion(passkey.publicKey, challenge, signature);
    setVerified(ok);
    if (ok) setCounter((c) => c + 1);
  });

  return (
    <LabFrame icon={<ShieldCheck className="h-4 w-4 text-amber-500" />} title="Live Web Crypto Auth Ceremony Lab" actions={<Badge variant="amber">Real crypto.subtle</Badge>}>
      <Tabs defaultValue="oauth" className="p-4">
        {cryptoError && <div className="mb-3 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{cryptoError}</div>}
        <TabsList>
          <TabsTrigger value="oauth">OAuth 2.0 + PKCE</TabsTrigger>
          <TabsTrigger value="passkey">Passkey (ECDSA P-256)</TabsTrigger>
        </TabsList>

        <TabsContent value="oauth" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleGeneratePkce}>1. Generate Real PKCE Bundle</Button>
            <Button size="sm" variant="outline" disabled={!pkce} onClick={() => setPkceVerified(true)}>2. Simulate Token Exchange</Button>
          </div>
          {pkce ? (
            <div className="grid gap-2.5 text-xs font-mono">
              {[
                { label: "state (stored in HttpOnly cookie for CSRF defense)", val: pkce.state, cls: "text-foreground" },
                { label: "code_verifier (kept secret on Relay server)", val: pkce.codeVerifier, cls: "text-indigo-500 dark:text-indigo-300" },
                { label: "code_challenge = BASE64URL(SHA-256(code_verifier))", val: pkce.codeChallenge, cls: "text-cyan-600 dark:text-cyan-300" },
              ].map((row) => (
                <div key={row.label} className="rounded-lg border border-border bg-muted/40 p-3">
                  <p className="text-muted-foreground mb-1 font-sans font-semibold">{row.label}</p>
                  <p className={`break-all ${row.cls}`}>{row.val}</p>
                </div>
              ))}
              {pkceVerified && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 font-sans text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>SHA-256(verifier) matched code_challenge! GitHub issued access token and Relay created a hashed session cookie.</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Click "Generate Real PKCE Bundle" to compute a cryptographic verifier and SHA-256 challenge using your browser's Web Crypto API.</p>
          )}
        </TabsContent>

        <TabsContent value="passkey" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleRegisterPasskey}><KeyRound className="h-3.5 w-3.5" />1. Register ECDSA P-256 Keypair</Button>
            <Button size="sm" variant="outline" disabled={!passkey} onClick={handleSign}>2. Sign Challenge</Button>
            <Button size="sm" variant="outline" disabled={!signature} onClick={handleVerify}>3. Verify Signature</Button>
          </div>
          {passkey ? (
            <div className="space-y-2.5 text-xs font-mono">
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2">
                <span className="truncate"><strong className="font-sans">Credential ID:</strong> {passkey.credentialId}</span>
                <Badge variant="indigo">sign_counter: {counter}</Badge>
              </div>
              <div className="rounded-lg border border-border bg-muted/40 p-3">
                <p className="font-sans font-semibold text-muted-foreground mb-1">Public Key JWK (stored in SQLite passkeys table; private key stays locked in device)</p>
                <p className="break-all text-[11px]">{JSON.stringify(passkey.publicKeyJwk)}</p>
              </div>
              {challenge && (
                <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1.5">
                  <p className="font-sans font-semibold text-muted-foreground">Signed Challenge Assertion</p>
                  <p className="break-all text-cyan-600 dark:text-cyan-300">challenge: {challenge}</p>
                  <p className="break-all text-amber-600 dark:text-amber-300">signature: {signature}</p>
                </div>
              )}
              {verified !== null && (
                <div className={`flex items-center gap-2 rounded-lg border p-3 font-sans ${verified ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300"}`}>
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{verified ? `Assertion cryptographically verified! sign_counter incremented to ${counter}.` : "Signature verification failed."}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Generate a real in-browser ECDSA P-256 keypair to walk through the WebAuthn registration and sign-in assertion flow.</p>
          )}
        </TabsContent>
      </Tabs>
    </LabFrame>
  );
}
