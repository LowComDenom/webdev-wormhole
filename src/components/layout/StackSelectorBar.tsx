import { BACKEND_LABELS, DATABASE_LABELS, FRONTEND_LABELS, PACKAGE_MANAGER_LABELS, SHELL_LABELS, useStack, type BackendPath, type DatabasePath, type FrontendPath, type PackageManagerPath, type ShellPath } from "@/context/StackContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function StackSelectorBar({ compact = false }: { compact?: boolean }) {
  const { stack, setFrontend, setBackend, setDatabase, setShell, setPackageManager } = useStack();
  const dims = [
    { label: "UI", value: stack.frontend, options: FRONTEND_LABELS, minW: "min-w-[140px]", onChange: (v: string) => setFrontend(v as FrontendPath) },
    { label: "API", value: stack.backend, options: BACKEND_LABELS, minW: "min-w-[175px]", onChange: (v: string) => setBackend(v as BackendPath) },
    { label: "DB", value: stack.database, options: DATABASE_LABELS, minW: "min-w-[145px]", onChange: (v: string) => setDatabase(v as DatabasePath) },
    { label: "Pkg", value: stack.packageManager, options: PACKAGE_MANAGER_LABELS, minW: "min-w-[115px]", onChange: (v: string) => setPackageManager(v as PackageManagerPath) },
    { label: "Shell", value: stack.shell, options: SHELL_LABELS, minW: "min-w-[175px]", onChange: (v: string) => setShell(v as ShellPath) },
  ];

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${compact ? "" : "rounded-xl border border-border bg-card/80 p-3"}`}>
      {dims.map((d) => (
        <div key={d.label} className={`flex items-center gap-1.5 ${d.minW}`}>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{d.label}</span>
          <Select value={d.value} onValueChange={d.onChange}>
            <SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(d.options).map(([k, text]) => (
                <SelectItem key={k} value={k}>{text}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      ))}
    </div>
  );
}
