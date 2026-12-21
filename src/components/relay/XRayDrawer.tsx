import { Link } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";
import { useStack, FRONTEND_LABELS, DATABASE_LABELS, BACKEND_LABELS } from "@/context/StackContext";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { CodeBlock } from "@/components/lesson/CodeBlock";

export interface XRayTopic {
  id: string;
  title: string;
  summary: string;
  tables: string[];
  endpoint: string;
  lessonSlug: string;
  snippet: string;
  language: string;
}

export const XRAY_TOPICS: Record<string, XRayTopic> = {
  auth: {
    id: "auth",
    title: "Accounts, OAuth PKCE & Passkeys",
    summary: "Sessions use SHA-256 hashed opaque tokens in HttpOnly; Secure; SameSite=Lax cookies, linked to OAuth and ECDSA P-256 passkey credentials.",
    tables: ["users", "oauth_accounts", "passkeys", "sessions"],
    endpoint: "POST /api/auth/passkey/verify",
    lessonSlug: "passkeys-webauthn",
    language: "sql",
    snippet: `SELECT u.id, u.handle, p.sign_counter
FROM passkeys p
JOIN users u ON u.id = p.user_id
WHERE p.credential_id = ?;`,
  },
  groups: {
    id: "groups",
    title: "3+ Person Message Groups",
    summary: "DMs and groups share the same normalized schema. A junction table tracks owners, admins, and members inside atomic transactions.",
    tables: ["conversations", "conversation_members"],
    endpoint: "POST /api/conversations",
    lessonSlug: "crud-upserts-transactions",
    language: "sql",
    snippet: `INSERT INTO conversation_members (conversation_id, user_id, member_role)
VALUES (?, ?, 'member');`,
  },
  media: {
    id: "media",
    title: "Image & Audio Pipeline",
    summary: "Uploads are verified by magic bytes, saved in R2, streamed with HTTP 206 Range headers for Safari scrubbing, and indexed by OCR/transcripts.",
    tables: ["attachments"],
    endpoint: "GET /api/media/:key (Range: bytes=...)",
    lessonSlug: "media-upload-range-streaming",
    language: "http",
    snippet: `HTTP/1.1 206 Partial Content
Accept-Ranges: bytes
Content-Range: bytes 0-65535/134444`,
  },
  search: {
    id: "search",
    title: "Group-Wide Hybrid Search",
    summary: "Scores message body, attachment filename, image OCR/captions, and audio transcripts using Okapi BM25 + Damerau-Levenshtein fuzzy matching.",
    tables: ["messages", "attachments", "search_index (FTS5)"],
    endpoint: "GET /api/conversations/:id/search?q=...",
    lessonSlug: "bm25-fuzzy-ranking-algorithms",
    language: "sql",
    snippet: `SELECT message_id, bm25(search_index, 0, 0, 1.0, 1.35, 1.5) AS rank
FROM search_index
WHERE conversation_id = ? AND search_index MATCH ?
ORDER BY rank ASC;`,
  },
  stats: {
    id: "stats",
    title: "User Statistics & Analytics",
    summary: "Calculated directly in SQL via CTEs, COUNT(DISTINCT), LAG() reply latency gaps, and RANK() window functions.",
    tables: ["messages", "attachments", "users"],
    endpoint: "GET /api/stats",
    lessonSlug: "analytics-ctes-window-functions",
    language: "sql",
    snippet: `LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at)`,
  },
};

export function XRayDrawer({
  topic,
  onClose,
}: {
  topic: XRayTopic | null;
  onClose: () => void;
}) {
  const { stack } = useStack();

  return (
    <Sheet open={Boolean(topic)} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="space-y-4">
        {topic && (
          <>
            <SheetHeader>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="indigo" className="gap-1">
                  <Sparkles className="h-3 w-3" />
                  X-Ray Architecture View
                </Badge>
              </div>
              <SheetTitle>{topic.title}</SheetTitle>
              <SheetDescription>{topic.summary}</SheetDescription>
            </SheetHeader>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-muted-foreground mb-1.5">Active Stack Context</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">{FRONTEND_LABELS[stack.frontend]}</Badge>
                  <Badge variant="secondary">{BACKEND_LABELS[stack.backend]}</Badge>
                  <Badge variant="secondary">{DATABASE_LABELS[stack.database]}</Badge>
                </div>
              </div>

              <div>
                <p className="font-semibold text-muted-foreground mb-1.5">Database Tables</p>
                <div className="flex flex-wrap gap-1.5">
                  {topic.tables.map((t) => (
                    <Badge key={t} variant="cyan" className="font-mono text-[10.5px]">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-muted-foreground mb-1">Primary Endpoint</p>
                <code className="block rounded-md border border-border bg-muted px-2.5 py-1.5 font-mono text-[11px]">
                  {topic.endpoint}
                </code>
              </div>

              <CodeBlock code={topic.snippet} language={topic.language} showLineNumbers={false} />

              <Button asChild className="w-full" onClick={onClose}>
                <Link to={`/lesson/${topic.lessonSlug}`}>
                  Open Full Teaching Lesson
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
