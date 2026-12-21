import { useMemo, useState } from "react";
import { BarChart3, ChevronDown, ChevronUp, FileAudio, FileImage, MessageSquare, Users } from "lucide-react";
import type { RelayConversation, RelayMessage, RelayUser } from "./relayData";
import { CodeBlock } from "@/components/lesson/CodeBlock";

export function RelayStatsView({
  messages,
  conversations,
  users,
  currentUserId,
}: {
  messages: RelayMessage[];
  conversations: RelayConversation[];
  users: RelayUser[];
  currentUserId: string;
}) {
  const [showSql, setShowSql] = useState(false);

  const stats = useMemo(() => {
    const myMsgs = messages.filter((m) => m.senderId === currentUserId);
    const totalImages = messages.reduce(
      (acc, m) => acc + m.attachments.filter((a) => a.kind === "image").length,
      0
    );
    const totalAudio = messages.reduce(
      (acc, m) => acc + m.attachments.filter((a) => a.kind === "audio").length,
      0
    );
    const groupCount = conversations.filter((c) => c.kind === "group").length;

    const perUser = users
      .map((u) => {
        const count = messages.filter((m) => m.senderId === u.id).length;
        const attCount = messages
          .filter((m) => m.senderId === u.id)
          .reduce((acc, m) => acc + m.attachments.length, 0);
        return { user: u, count, attCount };
      })
      .sort((a, b) => b.count - a.count);

    const maxUserCount = Math.max(1, ...perUser.map((p) => p.count));
    return { myMsgs: myMsgs.length, totalMsgs: messages.length, totalImages, totalAudio, groupCount, perUser, maxUserCount };
  }, [messages, conversations, users, currentUserId]);

  const sqlSnippet = `WITH user_totals AS (
  SELECT u.id, u.handle,
    COUNT(DISTINCT m.id) AS message_count,
    COUNT(DISTINCT a.id) AS attachment_count
  FROM users u
  LEFT JOIN messages m ON m.sender_id = u.id
  LEFT JOIN attachments a ON a.message_id = m.id
  GROUP BY u.id
)
SELECT handle, message_count, attachment_count,
  RANK() OVER (ORDER BY message_count DESC) AS activity_rank
FROM user_totals
ORDER BY activity_rank ASC;`;

  return (
    <div className="p-5 space-y-5 overflow-y-auto h-full">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-amber-500" />
          <h3 className="text-base font-bold">Live User Statistics & Analytics</h3>
        </div>
        <button
          type="button"
          onClick={() => setShowSql((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-accent cursor-pointer"
        >
          {showSql ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          {showSql ? "Hide SQL Query" : "View Underlying SQL"}
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total Messages", value: stats.totalMsgs, sub: `${stats.myMsgs} sent by you`, icon: MessageSquare, color: "text-indigo-500" },
          { label: "Active Groups (3+)", value: stats.groupCount, sub: `${conversations.length} total threads`, icon: Users, color: "text-emerald-500" },
          { label: "Images Uploaded", value: stats.totalImages, sub: "OCR-indexed", icon: FileImage, color: "text-cyan-500" },
          { label: "Voice Notes", value: stats.totalAudio, sub: "Transcript-indexed", icon: FileAudio, color: "text-rose-500" },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-border bg-background p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>{card.label}</span>
              <card.icon className={`h-4 w-4 ${card.color}`} />
            </div>
            <p className="text-2xl font-bold tracking-tight">{card.value}</p>
            <p className="text-[11px] text-muted-foreground">{card.sub}</p>
          </div>
        ))}
      </div>

      {showSql && <CodeBlock code={sqlSnippet} language="sql" filename="queries/user-stats.sql" />}

      <div className="rounded-xl border border-border bg-background p-4 space-y-3">
        <h4 className="text-sm font-semibold">Team Activity Leaderboard</h4>
        <div className="space-y-3">
          {stats.perUser.map(({ user, count, attCount }) => (
            <div key={user.id} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: user.accentColor }}
                  />
                  {user.displayName} <span className="text-muted-foreground">@{user.handle}</span>
                </span>
                <span className="font-mono text-muted-foreground">
                  {count} msgs · {attCount} media
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.round((count / stats.maxUserCount) * 100)}%`,
                    backgroundColor: user.accentColor,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
