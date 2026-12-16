import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/auth";
import { kindOf } from "@/lib/constants";
import { ui, cx, formatDate } from "@/lib/ui";
import { StatusBadge } from "@/components/Badges";
import ConfirmButton from "@/components/ConfirmButton";

async function deleteMine(fd: FormData) {
  "use server";
  const supabase = await createClient();
  await supabase.rpc("delete_my_submission", { p_kind: kindOf(String(fd.get("kind") ?? "")) });
  revalidatePath("/");
  redirect("/me");
}

type Sub = {
  id: string; kind: string; status: string; updated_at: string; published_at: string | null;
  final_company: { name: string } | null; company_experiences: { id: string }[];
};

const KIND_TEXT = {
  placement: { title: "Placement", empty: "You haven't shared your placement experience yet." },
  internship: { title: "Internship", empty: "You haven't shared your internship experience yet." },
} as const;

export default async function MePage() {
  const access = await requireMember();
  const supabase = await createClient();
  const { data } = await supabase
    .from("submissions")
    .select("id,kind,status,updated_at,published_at,final_company:companies(name),company_experiences(id)")
    .eq("author_id", access.userId!);
  const subs = (data ?? []) as unknown as Sub[];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className={ui.h1}>My posts</h1>
        <p className="mt-1 text-sm text-slate-600">You can write one placement post and one internship post.</p>
      </div>

      {(["placement", "internship"] as const).map((kind) => {
        const sub = subs.find((x) => kindOf(x.kind) === kind);
        const t = KIND_TEXT[kind];
        if (!sub) {
          return (
            <div key={kind} className={ui.card}>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{t.title}</p>
              <p className="mt-2 text-slate-700">{t.empty}</p>
              <p className="mt-1 text-sm text-slate-500">It takes about 10 minutes. You can save a draft and finish later.</p>
              <Link href={`/submit?kind=${kind}`} className={cx(ui.btn, ui.primary, "mt-4")}>
                Share your {kind} experience
              </Link>
            </div>
          );
        }
        return (
          <div key={kind} className={cx(ui.card, "space-y-4")}>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{t.title}</p>
                <p className="mt-1 font-medium text-slate-900">{sub.final_company?.name ?? `${t.title} story`}</p>
              </div>
              <StatusBadge status={sub.status} />
            </div>
            <p className="text-sm text-slate-600">
              {sub.company_experiences.length} company experience{sub.company_experiences.length === 1 ? "" : "s"} ·
              last updated {formatDate(sub.updated_at)}
            </p>
            {sub.status === "draft" && <p className="text-sm text-amber-700">This is a draft. Only you can see it. Open it and press Submit when ready.</p>}
            {sub.status === "pending" && <p className="text-sm text-amber-700">Submitted. It will go live once an admin approves it.</p>}
            {sub.status === "hidden" && <p className="text-sm text-red-700">An admin has hidden this post. Contact an admin if you think this is a mistake.</p>}
            <div className="flex flex-wrap gap-2">
              <Link href={`/submit?kind=${kind}`} className={cx(ui.btn, ui.primary)}>Edit</Link>
              <Link href={`/stories/${sub.id}`} className={cx(ui.btn, ui.secondary)}>View</Link>
              <form action={deleteMine}>
                <input type="hidden" name="kind" value={kind} />
                <ConfirmButton
                  message={`Delete your ${kind} post permanently? This cannot be undone.`}
                  className={cx(ui.btn, ui.ghost, "text-red-600")}
                >
                  Delete this post
                </ConfirmButton>
              </form>
            </div>
          </div>
        );
      })}
    </div>
  );
}
