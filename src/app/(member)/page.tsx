import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BRANCHES, KINDS, RESULTS } from "@/lib/constants";
import { cleanSearch, loadRounds } from "@/lib/queries";
import type { FeedRow } from "@/lib/types";
import { ui, cx } from "@/lib/ui";
import ExperienceCard, { EmptyState } from "@/components/ExperienceCard";

const PAGE_SIZE = 20;

type SP = { q?: string; type?: string; company?: string; role?: string; branch?: string; batch?: string; result?: string; page?: string };

export default async function BrowsePage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const page = Math.max(1, Number(sp.page) || 1);
  const q = cleanSearch(sp.q);
  const role = cleanSearch(sp.role);

  let query = supabase
    .from("experience_feed")
    .select("*", { count: "exact" })
    .order("published_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  if (q) {
    const p = `%${q}%`;
    query = query.or(
      `company_name.ilike.${p},role.ilike.${p},rounds_text.ilike.${p},tips.ilike.${p},impressed.ilike.${p},mistakes.ilike.${p}`
    );
  }
  const type = KINDS.some((k) => k.value === sp.type) ? sp.type : undefined;
  if (type) query = query.eq("kind", type);
  if (sp.company) query = query.eq("company_id", sp.company);
  if (role) query = query.ilike("role", `%${role}%`);
  if (sp.branch) query = query.eq("branch", sp.branch);
  if (sp.batch) query = query.eq("batch", sp.batch);
  if (sp.result) query = query.eq("result", sp.result);

  const [{ data, count }, { data: companies }, { data: batches }] = await Promise.all([
    query,
    supabase.from("company_stats").select("id,name").gt("experience_count", 0).order("name"),
    supabase.from("batches").select("name").order("sort_order", { ascending: false }),
  ]);

  const rows = (data ?? []) as FeedRow[];
  const rounds = await loadRounds(supabase, rows.map((r) => r.id));
  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = !!(q || type || sp.company || role || sp.branch || sp.batch || sp.result);

  const pageLink = (n: number) => {
    const params = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
    params.set("page", String(n));
    return `/?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-indigo-600">Learn from your seniors</p>
        <h1 className={cx(ui.h1, "mt-1")}>Interview experiences</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Real placement and internship interview stories from IITK seniors. Search by company, role or even a question like &quot;LRU cache&quot;.
        </p>
      </div>

      <form className={cx(ui.card, "grid gap-3 md:grid-cols-6")} method="get">
        <input name="q" defaultValue={sp.q} placeholder="Search companies, questions, tips..." className={cx(ui.input, "md:col-span-2")} />
        <select name="type" defaultValue={type ?? ""} className={ui.input}>
          <option value="">Placement + internship</option>
          {KINDS.map((k) => (
            <option key={k.value} value={k.value}>{k.label} only</option>
          ))}
        </select>
        <select name="company" defaultValue={sp.company ?? ""} className={ui.input}>
          <option value="">All companies</option>
          {(companies ?? []).map((c: { id: string; name: string }) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input name="role" defaultValue={sp.role} placeholder="Role (e.g. SDE, Quant)" className={ui.input} />
        <select name="branch" defaultValue={sp.branch ?? ""} className={ui.input}>
          <option value="">All branches</option>
          {BRANCHES.map((b) => (
            <option key={b.value} value={b.value}>{b.value}</option>
          ))}
        </select>
        <select name="batch" defaultValue={sp.batch ?? ""} className={ui.input}>
          <option value="">All batches</option>
          {(batches ?? []).map((b: { name: string }) => (
            <option key={b.name} value={b.name}>{b.name}</option>
          ))}
        </select>
        <select name="result" defaultValue={sp.result ?? ""} className={ui.input}>
          <option value="">Any result</option>
          {RESULTS.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <div className="flex gap-2 md:col-span-4">
          <button className={cx(ui.btn, ui.primary)}>Search</button>
          {hasFilters && (
            <Link href="/" className={cx(ui.btn, ui.ghost)}>Clear</Link>
          )}
        </div>
      </form>

      <p className="text-sm text-slate-500"><span className="font-semibold text-slate-900">{total}</span> experience{total === 1 ? "" : "s"} found</p>

      {rows.length === 0 ? (
        <EmptyState title={hasFilters ? "Nothing matches these filters" : "No experiences yet"}>
          {hasFilters ? "Try removing a filter." : (
            <>Be the first! <Link href="/submit" className="text-indigo-600 hover:underline">Share your experience</Link>.</>
          )}
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((r) => (
            <ExperienceCard key={r.id} exp={r} rounds={rounds[r.id]} />
          ))}
        </div>
      )}

      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={pageLink(page - 1)} className={cx(ui.btn, ui.secondary)}>← Previous</Link>}
          <span className="text-slate-500">Page {page} of {pages}</span>
          {page < pages && <Link href={pageLink(page + 1)} className={cx(ui.btn, ui.secondary)}>Next →</Link>}
        </div>
      )}
    </div>
  );
}
