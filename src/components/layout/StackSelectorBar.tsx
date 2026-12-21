import {
  BACKEND_LABELS,
  DATABASE_LABELS,
  FRONTEND_LABELS,
  useStack,
  type BackendPath,
  type DatabasePath,
  type FrontendPath,
} from "@/context/StackContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function StackSelectorBar({ compact = false }: { compact?: boolean }) {
  const { stack, setFrontend, setBackend, setDatabase } = useStack();

  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 ${
        compact ? "" : "rounded-xl border border-border bg-card/80 p-3"
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-[140px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          UI
        </span>
        <Select value={stack.frontend} onValueChange={(v) => setFrontend(v as FrontendPath)}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(FRONTEND_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-1.5 min-w-[175px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          API
        </span>
        <Select value={stack.backend} onValueChange={(v) => setBackend(v as BackendPath)}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(BACKEND_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-1.5 min-w-[145px]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          DB
        </span>
        <Select value={stack.database} onValueChange={(v) => setDatabase(v as DatabasePath)}>
          <SelectTrigger className="h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(DATABASE_LABELS).map(([k, label]) => (
              <SelectItem key={k} value={k}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
