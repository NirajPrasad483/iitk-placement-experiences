import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { cleanSearch } from "@/lib/queries";
import { ui, cx } from "@/lib/ui";
import { EmptyState } from "@/components/ExperienceCard";

type Stat = { id: string; name: string; experience_count: number; selected_count: number };

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; all?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const q = cleanSearch(sp.q);
  const showAll = sp.all === "1";

  let query = supabase.from("company_stats").select("*").order("experience_count", { ascending: false }).order("name");
  if (q) query = query.ilike("name", `%${q}%`);
  if (!showAll) query = query.gt("experience_count", 0);
  const { data } = await query;
  const rows = (data ?? []) as Stat[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className={ui.h1}>Companies</h1>
        <p className="mt-1 text-sm text-slate-600">Open a company to see every interview experience for it.</p>
      </div>

      <form className="flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={sp.q} placeholder="Search a company..." className={cx(ui.input, "max-w-sm")} />
        {showAll && <input type="hidden" name="all" value="1" />}
        <button className={cx(ui.btn, ui.primary)}>Search</button>
        <Link
          href={showAll ? `/companies${q ? `?q=${encodeURIComponent(q)}` : ""}` : `/companies?all=1${q ? `&q=${encodeURIComponent(q)}` : ""}`}
          className={cx(ui.btn, ui.ghost)}
        >
          {showAll ? "Only companies with experiences" : "Show all companies"}
        </Link>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No companies found" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => (
            <Link
              key={c.id}
              href={`/companies/${c.id}`}
              className={cx(ui.card, "flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md")}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base font-semibold text-indigo-700">
                {c.name.trim()[0]?.toUpperCase() ?? "?"}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-medium text-slate-900">{c.name}</span>
                <span className="mt-0.5 block text-sm text-slate-500">
                  {c.experience_count} experience{c.experience_count === 1 ? "" : "s"}
                  {c.selected_count > 0 && ` · ${c.selected_count} selected`}
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
