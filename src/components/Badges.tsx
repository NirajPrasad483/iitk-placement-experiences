import { ui, cx } from "@/lib/ui";
import { resultLabel } from "@/lib/constants";

export function ResultBadge({ result }: { result: string | null | undefined }) {
  const color =
    result === "selected"
      ? "bg-emerald-50 text-emerald-700"
      : result === "rejected"
        ? "bg-rose-50 text-rose-700"
        : result === "withdrew"
          ? "bg-amber-50 text-amber-700"
          : "bg-slate-100 text-slate-600";
  return <span className={cx(ui.badge, color)}>{resultLabel(result)}</span>;
}

export function Difficulty({ value }: { value: number | null | undefined }) {
  if (!value) return null;
  return (
    <span className="text-xs text-slate-500" title={`Difficulty ${value} out of 5`}>
      Difficulty{" "}
      <span className="tracking-tight text-amber-500">
        {"●".repeat(value)}
        <span className="text-slate-300">{"●".repeat(5 - value)}</span>
      </span>
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    published: "bg-emerald-50 text-emerald-700",
    pending: "bg-amber-50 text-amber-700",
    draft: "bg-slate-100 text-slate-600",
    hidden: "bg-rose-50 text-rose-700",
  };
  const label: Record<string, string> = {
    published: "Live",
    pending: "Waiting for approval",
    draft: "Draft",
    hidden: "Hidden by admin",
  };
  return <span className={cx(ui.badge, map[status] ?? map.draft)}>{label[status] ?? status}</span>;
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className={cx(ui.badge, "border border-slate-200 bg-slate-50 text-slate-700")}>{children}</span>;
}
