export function ActivityBars({
  days,
}: {
  days: Array<{ label: string; count: number }>;
}) {
  // Floor at 1 so empty datasets never divide by zero
  const max = Math.max(1, ...days.map((d) => d.count));

  return (
    <div
      className="flex h-36 items-end gap-2 rounded-xl border border-border bg-card p-4"
      role="img"
      aria-label="Daily messages chart"
    >
      {days.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1 h-full justify-end">
          <div
            className="w-full rounded-t bg-primary transition-all duration-300"
            style={{ height: `${Math.round((d.count / max) * 100)}%` }}
            title={`${d.label}: ${d.count} messages`}
          />
          <span className="text-[11px] text-muted-foreground">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
