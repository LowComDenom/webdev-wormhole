import { useEffect, useState } from "react";
import type { Database } from "sql.js";
import { Database as DbIcon, Play, RotateCcw, Table2 } from "lucide-react";
import {
  createRelayDatabase,
  executeSql,
  getSchemaMetadata,
  type SqlExecutionResult,
  type TableSchemaInfo,
} from "@/lib/sqliteRuntime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface PresetQuery {
  id: string;
  label: string;
  sql: string;
  note: string;
}

const PRESETS: PresetQuery[] = [
  {
    id: "groups",
    label: "3+ Groups & Roster",
    note: "Many-to-many junction join counting members per conversation.",
    sql: `SELECT c.id, c.kind, COALESCE(c.title, '(Direct Message)') AS title,
       COUNT(cm.user_id) AS member_count,
       GROUP_CONCAT('@' || u.handle, ', ') AS members
FROM conversations c
JOIN conversation_members cm ON cm.conversation_id = c.id
JOIN users u ON u.id = cm.user_id
GROUP BY c.id
ORDER BY member_count DESC;`,
  },
  {
    id: "stats",
    label: "CTEs & Window Functions",
    note: "Computes message counts, attachments, reply latency via LAG(), and RANK().",
    sql: `WITH gaps AS (
  SELECT sender_id, created_at,
    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,
    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender
  FROM messages
)
SELECT u.handle,
       COUNT(DISTINCT m.id) AS msgs,
       COUNT(DISTINCT a.id) AS attachments,
       ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != u.id
                      THEN g.created_at - g.prev_ts END), 1) AS avg_reply_sec,
       RANK() OVER (ORDER BY COUNT(DISTINCT m.id) DESC) AS rank
FROM users u
LEFT JOIN messages m ON m.sender_id = u.id
LEFT JOIN attachments a ON a.message_id = m.id
LEFT JOIN gaps g ON g.sender_id = u.id
GROUP BY u.id
ORDER BY rank ASC;`,
  },
  {
    id: "attachments",
    label: "Media & OCR/Transcripts",
    note: "Inspect searchable metadata attached to images and voice notes.",
    sql: `SELECT u.handle, m.conversation_id, a.kind, a.filename,
       COALESCE(a.ocr_text, a.transcript, a.caption) AS searchable_content
FROM attachments a
JOIN messages m ON m.id = a.message_id
JOIN users u ON u.id = m.sender_id
ORDER BY a.id ASC;`,
  },
  {
    id: "explain",
    label: "EXPLAIN QUERY PLAN",
    note: "Confirms SQLite uses our composite index instead of scanning the full table.",
    sql: `EXPLAIN QUERY PLAN
SELECT id, body, created_at
FROM messages
WHERE conversation_id = 'c_edge'
ORDER BY created_at DESC
LIMIT 20;`,
  },
  {
    id: "upsert",
    label: "UPSERT + RETURNING",
    note: "Updates Maya's status atomically and returns the updated row.",
    sql: `INSERT INTO profiles (user_id, display_name, bio, status_text, updated_at)
VALUES ('u_maya', 'Maya Chen', 'Staff fullstack engineer building edge-native messaging.', 'In the SQL Lab!', datetime('now'))
ON CONFLICT(user_id) DO UPDATE SET
  status_text = excluded.status_text,
  updated_at = datetime('now')
RETURNING user_id, display_name, status_text, updated_at;`,
  },
];

export function SqlWorkbench() {
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [schema, setSchema] = useState<TableSchemaInfo[]>([]);
  const [activePreset, setActivePreset] = useState(PRESETS[0].id);
  const [sql, setSql] = useState(PRESETS[0].sql);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);

  const init = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const nextDb = await createRelayDatabase();
      setDb(nextDb);
      setSchema(getSchemaMetadata(nextDb));
      setResult(executeSql(nextDb, PRESETS[0].sql));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to initialize SQLite WASM");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let instance: Database | null = null;
    const boot = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        instance = await createRelayDatabase();
        if (cancelled) {
          instance.close();
          return;
        }
        setDb(instance);
        setSchema(getSchemaMetadata(instance));
        setResult(executeSql(instance, PRESETS[0].sql));
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Failed to initialize SQLite WASM");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void boot();
    return () => {
      cancelled = true;
      instance?.close();
    };
  }, []);

  const runQuery = (overrideSql?: string) => {
    if (!db) return;
    const text = overrideSql ?? sql;
    const res = executeSql(db, text);
    setResult(res);
    setSchema(getSchemaMetadata(db));
  };

  const selectPreset = (preset: PresetQuery) => {
    setActivePreset(preset.id);
    setSql(preset.sql);
    runQuery(preset.sql);
  };

  const handleReset = () => {
    if (db) db.close();
    setActivePreset(PRESETS[0].id);
    setSql(PRESETS[0].sql);
    void init();
  };

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <DbIcon className="h-4 w-4 text-cyan-500" />
          <span className="text-sm font-semibold">Live SQLite Workbench (sql.js WASM)</span>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="emerald">In-Browser Engine</Badge>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-7 text-xs">
            <RotateCcw className="h-3 w-3" />
            Reset DB
          </Button>
        </div>
      </div>

      {loadError ? (
        <div className="p-6 text-sm text-destructive space-y-3">
          <p className="font-semibold">Could not load SQLite WASM runtime:</p>
          <p className="font-mono text-xs break-all">{loadError}</p>
          <Button size="sm" variant="outline" onClick={handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Retry Initialization
          </Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[220px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-border">
          {/* Schema Explorer */}
          <aside className="p-3.5 bg-muted/25 space-y-2.5 max-h-[460px] overflow-y-auto">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Table2 className="h-3.5 w-3.5" />
              Schema ({schema.length})
            </div>
            {loading ? (
              <div className="space-y-2">
                <div className="h-6 rounded animate-shimmer" />
                <div className="h-6 rounded animate-shimmer" />
                <div className="h-6 rounded animate-shimmer" />
              </div>
            ) : (
              <div className="space-y-2">
                {schema.map((tbl) => (
                  <button
                    key={tbl.name}
                    type="button"
                    onClick={() => {
                      const q = `SELECT * FROM ${tbl.name} LIMIT 12;`;
                      setSql(q);
                      runQuery(q);
                    }}
                    className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-left hover:border-primary/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11.5px] font-semibold truncate">{tbl.name}</span>
                      <span className="text-[10px] text-muted-foreground">{tbl.rowCount}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground font-mono">
                      {tbl.columns.map((c) => (c.pk ? `PK:${c.name}` : c.name)).join(", ")}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* Query Editor + Results */}
          <div className="p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p)}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activePreset === p.id
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="space-y-2">
              <Textarea
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                    e.preventDefault();
                    runQuery();
                  }
                }}
                rows={6}
                className="font-mono text-xs leading-relaxed bg-background"
                spellCheck={false}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">
                  {PRESETS.find((p) => p.id === activePreset)?.note}
                </span>
                <Button size="sm" onClick={() => runQuery()} disabled={loading || !db}>
                  <Play className="h-3.5 w-3.5" />
                  Run Query
                </Button>
              </div>
            </div>

            {result?.error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 font-mono text-xs text-destructive">
                SQL Error: {result.error}
              </div>
            ) : result ? (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{result.rows.length} row(s) returned</span>
                  <span className="font-mono">{result.elapsedMs} ms</span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-border max-h-[240px]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted border-b border-border">
                      <tr>
                        {result.columns.map((col) => (
                          <th key={col} className="px-3 py-2 font-mono font-semibold whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-mono">
                      {result.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-muted/35">
                          {row.map((val, cIdx) => (
                            <td key={cIdx} className="px-3 py-1.5 whitespace-nowrap max-w-[260px] truncate">
                              {val === null ? (
                                <span className="text-muted-foreground italic">NULL</span>
                              ) : (
                                String(val)
                              )}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
