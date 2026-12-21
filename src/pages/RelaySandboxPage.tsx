import { RelayApp } from "@/components/relay/RelayApp";

export function RelaySandboxPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">Live Relay Messaging App</h1>
        <p className="text-sm text-muted-foreground">
          Test all 7 features live—edit your profile, create a 3+ person group, send messages, upload images or voice notes, search inside attachment content, view live user stats, and toggle <strong>X-Ray Mode</strong> to inspect the SQL and architecture behind each piece.
        </p>
      </header>
      <RelayApp />
    </div>
  );
}
