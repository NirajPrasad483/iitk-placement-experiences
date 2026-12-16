// Shows ?msg=... (green) or ?err=... (red) after an admin action
export default function Flash({ msg, err }: { msg?: string; err?: string }) {
  if (!msg && !err) return null;
  return (
    <div className={`rounded-lg px-4 py-3 text-sm ${err ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-800"}`}>
      {err ?? msg}
    </div>
  );
}
