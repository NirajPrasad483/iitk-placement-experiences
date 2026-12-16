import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ui, cx, formatDate } from "@/lib/ui";
import Flash from "@/components/Flash";
import { StatusBadge } from "@/components/Badges";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { deletePost, setPostStatus } from "../actions";

type Row = {
  id: string; kind: string; status: string; author_name: string | null; author_email: string | null; anonymous: boolean;
  branch: string | null; batch: string | null; company_name: string | null; source: string;
  open_reports: number; updated_at: string;
};

const FILTERS = [
  { v: "", t: "All" },
  { v: "published", t: "Live" },
  { v: "pending", t: "Waiting" },
  { v: "draft", t: "Drafts" },
  { v: "hidden", t: "Hidden" },
];

export default async function AdminPostsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; msg?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.rpc("admin_list_submissions");
  const q = (sp.q ?? "").toLowerCase().trim();
  const rows = ((data ?? []) as Row[]).filter(
    (r) =>
      (!sp.status || r.status === sp.status) &&
      (!q || [r.author_name, r.author_email, r.company_name, r.branch, r.batch].some((x) => x?.toLowerCase().includes(q)))
  );

  return (
    <div className="space-y-4">
      <Flash msg={sp.msg} err={sp.err} />
      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.v}
            href={f.v ? `/admin/posts?status=${f.v}` : "/admin/posts"}
            className={cx("rounded-full border px-3 py-1 text-sm", (sp.status ?? "") === f.v ? "border-accent bg-accent text-on-accent" : "border-slate-300 bg-white")}
          >
            {f.t}
          </Link>
        ))}
        <form className="ml-auto flex gap-2">
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <input name="q" defaultValue={sp.q} placeholder="Search name, email, company" className={cx(ui.input, "w-64")} />
          <button className={cx(ui.btn, ui.secondary)}>Search</button>
        </form>
      </div>

      <p className="text-sm text-slate-500">
        {rows.length} post{rows.length === 1 ? "" : "s"}. Real names are shown here even for anonymous posts (only admins see this).
      </p>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Author</th>
              <th className="px-3 py-2">Type / company</th>
              <th className="px-3 py-2">Branch / batch</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Updated</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => {
              const backTo = "/admin/posts";
              return (
                <tr key={r.id} className="align-top">
                  <td className="px-3 py-2">
                    <p className="font-medium">{r.author_name ?? "-"}{r.anonymous && <span className="ml-1 text-xs text-slate-400">(anonymous)</span>}</p>
                    <p className="text-xs text-slate-500">{r.author_email ?? (r.source === "google_form" ? "from Google Form" : "")}</p>
                  </td>
                  <td className="px-3 py-2">
                    <span className="mr-1 text-xs text-slate-500">{r.kind === "internship" ? "Intern" : "Placement"} ·</span>
                    <Link href={`/stories/${r.id}`} className="text-indigo-600 hover:underline">{r.company_name ?? "Not filled"}</Link>
                    {r.open_reports > 0 && <span className={cx(ui.badge, "ml-2 bg-red-50 text-red-700")}>{r.open_reports} report{r.open_reports > 1 ? "s" : ""}</span>}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{[r.branch, r.batch].filter(Boolean).join(" / ") || "-"}</td>
                  <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                  <td className="px-3 py-2 text-slate-500">{formatDate(r.updated_at)}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-2">
                      {(r.status === "pending" || r.status === "hidden") && (
                        <form action={setPostStatus}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="published" />
                          <input type="hidden" name="back" value={backTo} />
                          <SubmitButton className={cx(ui.btn, ui.primary, "px-2 py-1 text-xs")}>
                            {r.status === "pending" ? "Approve" : "Unhide"}
                          </SubmitButton>
                        </form>
                      )}
                      {r.status === "published" && (
                        <form action={setPostStatus}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="status" value="hidden" />
                          <input type="hidden" name="back" value={backTo} />
                          <SubmitButton className={cx(ui.btn, ui.secondary, "px-2 py-1 text-xs")}>Hide</SubmitButton>
                        </form>
                      )}
                      <form action={deletePost}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="back" value={backTo} />
                        <ConfirmButton message="Delete this post permanently?" className={cx(ui.btn, ui.ghost, "px-2 py-1 text-xs text-red-600")}>
                          Delete
                        </ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-3 py-8 text-center text-slate-500">No posts.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
