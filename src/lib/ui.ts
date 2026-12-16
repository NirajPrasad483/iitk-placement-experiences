// Shared Tailwind class strings so every page looks the same.
const field =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100";

export const ui = {
  input: field,
  textarea: `${field} min-h-[110px] leading-6`,
  label: "mb-1.5 block text-sm font-medium text-slate-700",
  help: "mt-1 text-xs text-slate-500",
  card: "rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5",
  btn: "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50",
  primary: "bg-accent text-on-accent shadow-sm shadow-indigo-500/25 hover:bg-accent-hover",
  secondary: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  danger: "bg-danger text-on-accent hover:bg-danger-hover",
  ghost: "text-slate-600 hover:bg-slate-100",
  badge: "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
  h1: "text-3xl font-semibold tracking-tight text-slate-900",
  h2: "text-lg font-semibold text-slate-900",
};

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

export function formatDate(d: string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
