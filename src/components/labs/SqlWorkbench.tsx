import { useEffect, useState } from "react";
import type { Database } from "sql.js";
import { Database as DbIcon, Play, RotateCcw, Table2 } from "lucide-react";
import { createRelayDatabase, executeSql, getSchemaMetadata, type SqlExecutionResult, type TableSchemaInfo } from "@/lib/sqliteRuntime";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LabFrame } from "./LabFrame";

const PRESETS = [
  { id: "groups", label: "3+ Groups & Roster", note: "Many-to-many junction join counting members per conversation.", sql: "SELECT c.id, c.kind, COALESCE(c.title, '(Direct Message)') AS title,\n       COUNT(cm.user_id) AS member_count, GROUP_CONCAT('@' || u.handle, ', ') AS members\nFROM conversations c\nJOIN conversation_members cm ON cm.conversation_id = c.id\nJOIN users u ON u.id = cm.user_id\nGROUP BY c.id ORDER BY member_count DESC;" },
  { id: "stats", label: "CTEs & Window Functions", note: "Computes message counts, attachments, reply latency via LAG(), and RANK().", sql: "WITH gaps AS (\n  SELECT sender_id, created_at,\n    LAG(created_at) OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_ts,\n    LAG(sender_id)  OVER (PARTITION BY conversation_id ORDER BY created_at) AS prev_sender\n  FROM messages\n)\nSELECT u.handle, COUNT(DISTINCT m.id) AS msgs, COUNT(DISTINCT a.id) AS attachments,\n       ROUND(AVG(CASE WHEN g.prev_sender IS NOT NULL AND g.prev_sender != u.id THEN g.created_at - g.prev_ts END), 1) AS avg_reply_sec,\n       RANK() OVER (ORDER BY COUNT(DISTINCT m.id) DESC) AS rank\nFROM users u LEFT JOIN messages m ON m.sender_id = u.id LEFT JOIN attachments a ON a.message_id = m.id LEFT JOIN gaps g ON g.sender_id = u.id\nGROUP BY u.id ORDER BY rank ASC;" },
  { id: "attachments", label: "Media & OCR/Transcripts", note: "Inspect searchable metadata attached to images and voice notes.", sql: "SELECT u.handle, m.conversation_id, a.kind, a.filename,\n       COALESCE(a.ocr_text, a.transcript, a.caption) AS searchable_content\nFROM attachments a JOIN messages m ON m.id = a.message_id JOIN users u ON u.id = m.sender_id\nORDER BY a.id ASC;" },
  { id: "explain", label: "EXPLAIN QUERY PLAN", note: "Confirms SQLite uses our composite index instead of scanning the full table.", sql: "EXPLAIN QUERY PLAN\nSELECT id, body, created_at FROM messages\nWHERE conversation_id = 'c_edge' ORDER BY created_at DESC LIMIT 20;" },
  { id: "upsert", label: "UPSERT + RETURNING", note: "Updates Maya's status and profile picture atomically and returns the updated row.", sql: "INSERT INTO profiles (user_id, display_name, bio, status_text, avatar_url, updated_at)\nVALUES ('u_maya', 'Maya Chen', 'Staff fullstack engineer building edge-native messaging.', 'In the SQL Lab!', '/api/media/avatars/u_maya/new-avatar.webp', datetime('now'))\nON CONFLICT(user_id) DO UPDATE SET status_text = excluded.status_text, avatar_url = excluded.avatar_url, updated_at = datetime('now')\nRETURNING user_id, display_name, status_text, avatar_url, updated_at;" },
];

export function SqlWorkbench() {
  const [db, setDb] = useState<Database | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [schema, setSchema] = useState<TableSchemaInfo[]>([]);
  const [activePreset, setActivePreset] = useState(PRESETS[0].id);
  const [sql, setSql] = useState(PRESETS[0].sql);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);

  const bootDb = async (isCancelled?: () => boolean) => {
    setLoading(true);
    setLoadError(null);
    try {
      const next = await createRelayDatabase();
      if (isCancelled?.()) { next.close(); return null; }
      setDb(next);
      setSchema(getSchemaMetadata(next));
      setResult(executeSql(next, PRESETS[0].sql));
      return next;
    } catch (err) {
      if (!isCancelled?.()) setLoadError(err instanceof Error ? err.message : "Failed to initialize SQLite WASM");
      return null;
    } finally {
      if (!isCancelled?.()) setLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    let instance: Database | null = null;
    void bootDb(() => cancelled).then((d) => { instance = d; });
    return () => { cancelled = true; instance?.close(); };
  }, []);

  const runQuery = (overrideSql?: string) => {
    if (!db) return;
    setResult(executeSql(db, overrideSql ?? sql));
    setSchema(getSchemaMetadata(db));
  };

  const handleReset = () => {
    db?.close();
    setActivePreset(PRESETS[0].id);
    setSql(PRESETS[0].sql);
    void bootDb();
  };

  return (
    <LabFrame
      icon={<DbIcon className="h-4 w-4 text-cyan-500" />}
      title="Live SQLite Workbench (sql.js WASM)"
      actions={
        <>
          <Badge variant="emerald">In-Browser Engine</Badge>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-7 text-xs"><RotateCcw className="h-3 w-3" />Reset DB</Button>
        </>
      }
    >
      {loadError ? (
        <div className="p-6 text-sm text-destructive space-y-3">
          <p className="font-semibold">Could not load SQLite WASM runtime:</p>
          <p className="font-mono text-xs break-all">{loadError}</p>
          <Button size="sm" variant="outline" onClick={handleReset}><RotateCcw className="h-3.5 w-3.5" />Retry Initialization</Button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[220px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-border">
          <aside className="p-3.5 bg-muted/25 space-y-2.5 max-h-[460px] overflow-y-auto">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground"><Table2 className="h-3.5 w-3.5" />Schema ({schema.length})</div>
            {loading ? (
              <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-6 rounded animate-shimmer" />)}</div>
            ) : (
              <div className="space-y-2">
                {schema.map((tbl) => (
                  <button key={tbl.name} type="button" onClick={() => { const q = `SELECT * FROM ${tbl.name} LIMIT 12;`; setSql(q); runQuery(q); }} className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-left hover:border-primary/60 transition-colors cursor-pointer">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11.5px] font-semibold truncate">{tbl.name}</span>
                      <span className="text-[10px] text-muted-foreground">{tbl.rowCount}</span>
                    </div>
                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground font-mono">{tbl.columns.map((c) => (c.pk ? `PK:${c.name}` : c.name)).join(", ")}</p>
                  </button>
                ))}
              </div>
            )}
          </aside>

          <div className="p-4 space-y-3 min-w-0">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((p) => (
                <button key={p.id} type="button" onClick={() => { setActivePreset(p.id); setSql(p.sql); runQuery(p.sql); }} className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${activePreset === p.id ? "border-primary bg-primary/15 text-primary" : "border-border bg-background text-muted-foreground hover:text-foreground"}`}>
                  {p.label}
                </button>
              ))}
            </div>
            <div className="space-y-2">
              <Textarea value={sql} onChange={(e) => setSql(e.target.value)} onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); runQuery(); } }} rows={6} className="font-mono text-xs leading-relaxed bg-background" spellCheck={false} />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{PRESETS.find((p) => p.id === activePreset)?.note}</span>
                <Button size="sm" onClick={() => runQuery()} disabled={loading || !db}><Play className="h-3.5 w-3.5" />Run Query</Button>
              </div>
            </div>
            {result?.error ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 font-mono text-xs text-destructive">SQL Error: {result.error}</div>
            ) : result && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{result.rows.length} row(s) returned</span><span className="font-mono">{result.elapsedMs} ms</span>
                </div>
                <div className="overflow-x-auto rounded-lg border border-border max-h-[240px]">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-muted border-b border-border">
                      <tr>{result.columns.map((col) => <th key={col} className="px-3 py-2 font-mono font-semibold whitespace-nowrap">{col}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-border font-mono">
                      {result.rows.map((row, r) => (
                        <tr key={r} className="hover:bg-muted/35">
                          {row.map((val, c) => <td key={c} className="px-3 py-1.5 whitespace-nowrap max-w-[260px] truncate">{val === null ? <span className="text-muted-foreground italic">NULL</span> : String(val)}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </LabFrame>
  );
}
