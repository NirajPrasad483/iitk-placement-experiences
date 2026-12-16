import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ui, cx, formatDate } from "@/lib/ui";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import { resolveReport, setPostStatus } from "../actions";

type Report = {
  id: string; reason: string; reporter_email: string | null; created_at: string; submission_id: string;
  submission: { status: string; final_company: { name: string } | null } | null;
};

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();

  const count = async (table: string, f?: (q: any) => any) => { // eslint-disable-line @typescript-eslint/no-explicit-any
    let q = supabase.from(table).select("*", { count: "exact", head: true });
    if (f) q = f(q);
    const { count } = await q;
    return count ?? 0;
  };

  const [members, live, pending, drafts, pendingCompanies, { data: reports }, { data: recent }] = await Promise.all([
    count("allowed_emails"),
    count("submissions", (q) => q.eq("status", "published")),
    count("submissions", (q) => q.eq("status", "pending")),
    count("submissions", (q) => q.eq("status", "draft")),
    count("companies", (q) => q.eq("status", "pending")),
    supabase
      .from("reports")
      .select("id,reason,reporter_email,created_at,submission_id,submission:submissions(status,final_company:companies(name))")
      .eq("resolved", false)
      .order("created_at", { ascending: false }),
    supabase.rpc("admin_list_submissions"),
  ]);

  const stats = [
    { label: "Members", value: members, href: "/admin/emails" },
    { label: "Live posts", value: live, href: "/admin/posts?status=published" },
    { label: "Waiting for approval", value: pending, href: "/admin/posts?status=pending" },
    { label: "Drafts", value: drafts, href: "/admin/posts?status=draft" },
    { label: "New companies to check", value: pendingCompanies, href: "/admin/companies" },
    { label: "Open reports", value: (reports ?? []).length, href: "#reports" },
  ];

  const recentPosts = ((recent ?? []) as { id: string; status: string; author_name: string | null; company_name: string | null; updated_at: string }[])
    .filter((p) => p.status !== "draft")
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <Flash msg={sp.msg} err={sp.err} />

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className={cx(ui.card, "p-4 hover:border-indigo-300")}>
            <p className="text-2xl font-semibold">{s.value}</p>
            <p className="text-xs text-slate-500">{s.label}</p>
          </Link>
        ))}
      </div>

      <section id="reports" className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Open reports</h2>
        {(reports ?? []).length === 0 && <p className="text-sm text-slate-500">No open reports.</p>}
        {((reports ?? []) as unknown as Report[]).map((r) => (
          <div key={r.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-200 p-3">
            <div className="text-sm">
              <p className="font-medium text-slate-900">{r.reason}</p>
              <p className="text-xs text-slate-500">
                On <Link href={`/stories/${r.submission_id}`} className="text-indigo-600 hover:underline">{r.submission?.final_company?.name ?? "a post"}</Link>
                {" "}· by {r.reporter_email} · {formatDate(r.created_at)}
                {r.submission?.status === "hidden" && " · post already hidden"}
              </p>
            </div>
            <div className="flex gap-2">
              {r.submission?.status !== "hidden" && (
                <form action={setPostStatus}>
                  <input type="hidden" name="id" value={r.submission_id} />
                  <input type="hidden" name="status" value="hidden" />
                  <input type="hidden" name="back" value="/admin/overview" />
                  <SubmitButton className={cx(ui.btn, ui.danger, "text-xs")}>Hide post</SubmitButton>
                </form>
              )}
              <form action={resolveReport}>
                <input type="hidden" name="id" value={r.id} />
                <SubmitButton className={cx(ui.btn, ui.secondary, "text-xs")}>Mark resolved</SubmitButton>
              </form>
            </div>
          </div>
        ))}
      </section>

      <section className={cx(ui.card, "space-y-3")}>
        <div className="flex items-center justify-between">
          <h2 className={ui.h2}>Latest posts</h2>
          <Link href="/admin/posts" className="text-sm text-indigo-600 hover:underline">All posts →</Link>
        </div>
        {recentPosts.length === 0 && <p className="text-sm text-slate-500">No posts yet.</p>}
        <ul className="divide-y divide-slate-100 text-sm">
          {recentPosts.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2">
              <Link href={`/stories/${p.id}`} className="hover:text-indigo-700">
                {p.company_name ?? "No company"} <span className="text-slate-500">· {p.author_name ?? "?"}</span>
              </Link>
              <span className="text-xs text-slate-500">{p.status} · {formatDate(p.updated_at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
