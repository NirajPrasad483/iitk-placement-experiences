import { createClient } from "@/lib/supabase/server";
import { ui, cx, formatDate } from "@/lib/ui";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { approveCompany, deleteCompany, importCompanies, mergeCompany, renameCompany } from "../actions";

type Company = { id: string; name: string; status: string; created_at: string };

export default async function AdminCompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; msg?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [{ data: all }, { data: stats }] = await Promise.all([
    supabase.from("companies").select("id,name,status,created_at").order("name").limit(5000),
    supabase.from("company_stats").select("id,experience_count"),
  ]);
  const companies = (all ?? []) as Company[];
  const used = new Map(((stats ?? []) as { id: string; experience_count: number }[]).map((s) => [s.id, s.experience_count]));
  const approved = companies.filter((c) => c.status === "approved");
  const pending = companies.filter((c) => c.status === "pending");
  const q = (sp.q ?? "").toLowerCase().trim();
  const shown = q ? approved.filter((c) => c.name.toLowerCase().includes(q)) : approved;

  return (
    <div className="space-y-6">
      <Flash msg={sp.msg} err={sp.err} />

      <section className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>New companies added by members ({pending.length})</h2>
        <p className="text-sm text-slate-500">
          Approve if the name is correct. If it&apos;s a duplicate or typo (e.g. &quot;Goldman Sach&quot;), merge it into the right company.
        </p>
        {pending.length === 0 && <p className="text-sm text-slate-500">Nothing to check.</p>}
        {pending.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/40 p-3">
            <form action={renameCompany} className="flex gap-2">
              <input type="hidden" name="id" value={c.id} />
              <input name="name" defaultValue={c.name} className={cx(ui.input, "w-56")} />
              <SubmitButton className={cx(ui.btn, ui.secondary, "text-xs")}>Rename</SubmitButton>
            </form>
            <form action={approveCompany}>
              <input type="hidden" name="id" value={c.id} />
              <SubmitButton className={cx(ui.btn, ui.primary, "text-xs")}>Approve</SubmitButton>
            </form>
            <form action={mergeCompany} className="flex gap-2">
              <input type="hidden" name="id" value={c.id} />
              <select name="into" className={cx(ui.input, "w-56")} defaultValue="">
                <option value="">Merge into...</option>
                {approved.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
              <SubmitButton className={cx(ui.btn, ui.secondary, "text-xs")}>Merge</SubmitButton>
            </form>
            <span className="ml-auto text-xs text-slate-500">added {formatDate(c.created_at)}</span>
          </div>
        ))}
      </section>

      <form action={importCompanies} className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Bulk import companies</h2>
        <p className="text-sm text-slate-500">
          Paste one company per line, or upload a CSV/TXT file (first column = name). Existing names are skipped automatically.
        </p>
        <textarea name="names" placeholder={"Google\nMicrosoft\nGoldman Sachs"} className={ui.textarea} />
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" name="file" accept=".csv,.txt" className="text-sm" />
          <SubmitButton className={cx(ui.btn, ui.primary)}>Import</SubmitButton>
        </div>
      </form>

      <form action={mergeCompany} className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Merge two companies</h2>
        <p className="text-sm text-slate-500">All experiences from the first company move to the second, then the first is deleted.</p>
        <div className="flex flex-wrap items-center gap-2">
          <select name="id" className={cx(ui.input, "w-64")} defaultValue="" required>
            <option value="" disabled>Remove this one...</option>
            {approved.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <span className="text-slate-500">→</span>
          <select name="into" className={cx(ui.input, "w-64")} defaultValue="" required>
            <option value="" disabled>...and keep this one</option>
            {approved.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <SubmitButton className={cx(ui.btn, ui.secondary)}>Merge</SubmitButton>
        </div>
      </form>

      <section className={cx(ui.card, "space-y-3")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={ui.h2}>All companies ({approved.length})</h2>
          <form className="flex gap-2">
            <input name="q" defaultValue={sp.q} placeholder="Search" className={cx(ui.input, "w-56")} />
            <button className={cx(ui.btn, ui.secondary)}>Search</button>
          </form>
        </div>
        <ul className="divide-y divide-slate-100">
          {shown.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 py-2">
              <form action={renameCompany} className="flex gap-2">
                <input type="hidden" name="id" value={c.id} />
                <input name="name" defaultValue={c.name} className={cx(ui.input, "w-64")} />
                <SubmitButton className={cx(ui.btn, ui.ghost, "text-xs")}>Save name</SubmitButton>
              </form>
              <span className="text-xs text-slate-500">{used.get(c.id) ?? 0} experiences</span>
              <form action={deleteCompany} className="ml-auto">
                <input type="hidden" name="id" value={c.id} />
                <ConfirmButton message={`Delete ${c.name}?`} className={cx(ui.btn, ui.ghost, "text-xs text-red-600")}>Delete</ConfirmButton>
              </form>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
