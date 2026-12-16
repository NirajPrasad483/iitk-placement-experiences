import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { PREP_ROLES } from "@/lib/constants";
import { cleanSearch } from "@/lib/queries";
import { ui, cx } from "@/lib/ui";
import { Field, EmptyState } from "@/components/ExperienceCard";
import { Tag } from "@/components/Badges";

type PrepRow = {
  id: string;
  submission_id: string;
  role: string;
  topics: string | null;
  resources: string | null;
  branch: string | null;
  batch: string | null;
  prep_months: string | null;
  final_company_name: string | null;
  author_name: string | null;
  kind: string | null;
};

export default async function PrepPage({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const q = cleanSearch(sp.q);
  const role = PREP_ROLES.some((r) => r.role === sp.role) ? sp.role : undefined;

  let query = supabase.from("prep_feed").select("*").order("published_at", { ascending: false }).limit(100);
  if (role) query = query.eq("role", role);
  if (q) query = query.or(`topics.ilike.%${q}%,resources.ilike.%${q}%`);
  const { data } = await query;
  const rows = (data ?? []) as PrepRow[];

  return (
    <div className="space-y-6">
      <div>
        <h1 className={ui.h1}>Preparation by role</h1>
        <p className="mt-1 text-sm text-slate-600">What seniors studied and which resources they used.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Link href="/prep" className={cx("rounded-full border px-3 py-1 text-sm", !role ? "border-accent bg-accent text-on-accent" : "border-slate-300 bg-white text-slate-700")}>
          All roles
        </Link>
        {PREP_ROLES.map((r) => (
          <Link
            key={r.role}
            href={`/prep?role=${encodeURIComponent(r.role)}`}
            className={cx("rounded-full border px-3 py-1 text-sm", role === r.role ? "border-accent bg-accent text-on-accent" : "border-slate-300 bg-white text-slate-700")}
          >
            {r.role}
          </Link>
        ))}
      </div>

      <form method="get" className="flex gap-2">
        {role && <input type="hidden" name="role" value={role} />}
        <input name="q" defaultValue={sp.q} placeholder="Search topics or resources (e.g. Striver, probability)" className={cx(ui.input, "max-w-md")} />
        <button className={cx(ui.btn, ui.primary)}>Search</button>
      </form>

      {rows.length === 0 ? (
        <EmptyState title="No preparation notes yet" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {rows.map((p) => (
            <article key={p.id} className={ui.card}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-slate-900">{p.role}</p>
                {p.final_company_name && (
                  <span className="text-sm text-slate-500">
                    {p.kind === "internship" ? "Interned at" : "Placed at"} {p.final_company_name}
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {p.branch && <Tag>{p.branch}</Tag>}
                {p.batch && <Tag>{p.batch}</Tag>}
                {p.prep_months && <Tag>Prepared {p.prep_months} months</Tag>}
              </div>
              <div className="mt-3 space-y-3">
                <Field title="Topics studied" text={p.topics} />
                <Field title="Resources used" text={p.resources} />
              </div>
              <div className="mt-4 flex justify-between text-xs text-slate-500">
                <span>by {p.author_name ?? "Anonymous"}</span>
                <Link href={`/stories/${p.submission_id}`} className="font-medium text-indigo-600 hover:underline">Full story →</Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
