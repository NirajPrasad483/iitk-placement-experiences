import { createClient } from "@/lib/supabase/server";
import { ui, cx } from "@/lib/ui";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { addBatch, deleteBatch, toggleBatch } from "../actions";

export default async function BatchesPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("batches").select("*").order("sort_order", { ascending: false });
  const rows = (data ?? []) as { name: string; active: boolean }[];
  const next = `Y${String((new Date().getFullYear() + 1) % 100).padStart(2, "0")}`;

  return (
    <div className="max-w-xl space-y-6">
      <Flash msg={sp.msg} err={sp.err} />
      <form action={addBatch} className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Add a batch</h2>
        <p className="text-sm text-slate-500">Batches appear in the form&apos;s dropdown. Hidden batches stay on old posts but can&apos;t be picked.</p>
        <div className="flex gap-2">
          <input name="name" defaultValue={rows.some((r) => r.name === next) ? "" : next} placeholder="e.g. Y27" className={cx(ui.input, "w-40")} />
          <SubmitButton className={cx(ui.btn, ui.primary)}>Add</SubmitButton>
        </div>
      </form>
      <ul className={cx(ui.card, "divide-y divide-slate-100 p-0")}>
        {rows.map((b) => (
          <li key={b.name} className="flex items-center gap-3 px-5 py-2">
            <span className="w-16 font-medium">{b.name}</span>
            <span className={cx(ui.badge, b.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>{b.active ? "shown" : "hidden"}</span>
            <form action={toggleBatch} className="ml-auto">
              <input type="hidden" name="name" value={b.name} />
              <input type="hidden" name="active" value={String(!b.active)} />
              <SubmitButton className={cx(ui.btn, ui.ghost, "text-xs")}>{b.active ? "Hide" : "Show"}</SubmitButton>
            </form>
            <form action={deleteBatch}>
              <input type="hidden" name="name" value={b.name} />
              <ConfirmButton message={`Remove ${b.name} from the list?`} className={cx(ui.btn, ui.ghost, "text-xs text-red-600")}>Remove</ConfirmButton>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
