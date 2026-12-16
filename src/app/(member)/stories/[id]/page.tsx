import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/auth";
import { roundLabel } from "@/lib/constants";
import { ui, cx, formatDate } from "@/lib/ui";
import { Field } from "@/components/ExperienceCard";
import { Difficulty, ResultBadge, StatusBadge, Tag } from "@/components/Badges";
import ReportButton from "./ReportButton";

type Round = { id: string; round_type: string; questions: string | null; difficulty: number | null; sort_order: number };
type Exp = {
  id: string; role: string | null; result: string; impressed: string | null; tips: string | null;
  mistakes: string | null; difficulty: number | null; num_rounds: number | null; sort_order: number;
  company: { id: string; name: string } | null; interview_rounds: Round[];
};
type Story = {
  id: string; kind: string; author_id: string | null; status: string; anonymous: boolean; branch: string | null; degree: string | null;
  batch: string | null; final_role: string | null; job_location: string | null; ctc_range: string | null;
  is_ppo: boolean | null; campus: string | null; ppo_work: string | null; ppo_extra: string | null;
  ppo_mentor: string | null; ppo_culture: string | null; ppo_advice: string | null; prep_months: string | null;
  mistakes_to_avoid: string | null; overall_advice: string | null; process_feedback: string | null;
  published_at: string | null; final_company: { id: string; name: string } | null;
  role_preps: { id: string; role: string; topics: string | null; resources: string | null; sort_order: number }[];
  company_experiences: Exp[];
  submission_authors: { name: string | null } | null;
};

export default async function StoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const access = await getAccess();

  const { data } = await supabase
    .from("submissions")
    .select(
      `*, final_company:companies(id,name), role_preps(*), submission_authors(name),
       company_experiences(*, company:companies(id,name), interview_rounds(*))`
    )
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const s = data as Story;

  const isMine = s.author_id === access.userId;
  const author = s.anonymous && !access.isAdmin && !isMine ? "Anonymous" : s.submission_authors?.name ?? "Anonymous";
  const preps = [...s.role_preps].sort((a, b) => a.sort_order - b.sort_order);
  const exps = [...s.company_experiences].sort((a, b) => a.sort_order - b.sort_order);
  const intern = s.kind === "internship";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className={ui.card}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500">
              {intern ? "Internship" : "Placement"} · {author}
              {s.anonymous && (access.isAdmin || isMine) && " (posted anonymously)"}
            </p>
            <h1 className={`${ui.h1} mt-1`}>
              {s.final_company ? (
                <Link href={`/companies/${s.final_company.id}`} className="hover:text-indigo-700">{s.final_company.name}</Link>
              ) : intern ? "Internship story" : "Placement story"}
            </h1>
            <p className="text-slate-600">{s.final_role}</p>
          </div>
          {s.status !== "published" && <StatusBadge status={s.status} />}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {s.branch && <Tag>{s.branch}</Tag>}
          {s.degree && <Tag>{s.degree}</Tag>}
          {s.batch && <Tag>{s.batch}</Tag>}
          {s.is_ppo && <Tag>{intern ? "Got PPO" : "PPO"}</Tag>}
          {s.campus && <Tag>{s.campus === "on" ? "On-campus" : "Off-campus"}</Tag>}
          {s.job_location && <Tag>{s.job_location}</Tag>}
          {s.ctc_range && s.ctc_range !== "Prefer not to say" && <Tag>{intern ? "Stipend" : "CTC"} {s.ctc_range}</Tag>}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>{s.published_at ? `Shared on ${formatDate(s.published_at)}` : ""}</span>
          <div className="flex gap-3">
            {isMine && <Link href={`/submit?kind=${intern ? "internship" : "placement"}`} className="font-medium text-indigo-600 hover:underline">Edit my post</Link>}
            {!isMine && <ReportButton submissionId={s.id} />}
          </div>
        </div>
      </div>

      {(intern || s.is_ppo) && (s.ppo_work || s.ppo_extra || s.ppo_mentor || s.ppo_culture || s.ppo_advice) && (
        <section className={cx(ui.card, "space-y-4")}>
          <h2 className={ui.h2}>{intern ? "Internship experience" : "PPO details"}</h2>
          <Field title="What they worked on in the internship" text={s.ppo_work} />
          <Field title={intern ? "What helped them do well" : "What extra helped get the PPO"} text={s.ppo_extra} />
          <Field title="Relationship with mentor / manager" text={s.ppo_mentor} />
          <Field title="Culture and work-life balance" text={s.ppo_culture} />
          <Field title="Advice for future interns there" text={s.ppo_advice} />
        </section>
      )}

      {(preps.length > 0 || s.prep_months) && (
        <section className={cx(ui.card, "space-y-4")}>
          <h2 className={ui.h2}>Preparation</h2>
          {s.prep_months && <p className="text-sm text-slate-600">Prepared for about <b>{s.prep_months}</b> months.</p>}
          {preps.map((p) => (
            <div key={p.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <p className="font-medium text-slate-800">{p.role}</p>
              <div className="mt-2 space-y-2">
                <Field title="Topics" text={p.topics} />
                <Field title="Resources" text={p.resources} />
              </div>
            </div>
          ))}
        </section>
      )}

      {exps.length > 0 && (
        <section className="space-y-4">
          <h2 className={ui.h2}>Interview experiences ({exps.length})</h2>
          {exps.map((e) => {
            const rounds = [...e.interview_rounds].sort((a, b) => a.sort_order - b.sort_order);
            return (
              <article key={e.id} id={`exp-${e.id}`} className={cx(ui.card, "scroll-mt-24 space-y-4")}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold">
                      {e.company ? (
                        <Link href={`/companies/${e.company.id}`} className="hover:text-indigo-700">{e.company.name}</Link>
                      ) : "Company not given"}
                    </h3>
                    <p className="text-sm text-slate-600">{e.role || "Role not mentioned"}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <ResultBadge result={e.result} />
                    <Difficulty value={e.difficulty} />
                  </div>
                </div>
                {rounds.length === 0 && e.num_rounds ? (
                  <p className="text-sm text-slate-500">{e.num_rounds} rounds</p>
                ) : null}
                {rounds.map((r, i) => (
                  <div key={r.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">Round {i + 1}: {roundLabel(r.round_type)}</p>
                      <Difficulty value={r.difficulty} />
                    </div>
                    {r.questions && <p className="prose-text mt-2 text-sm text-slate-700">{r.questions}</p>}
                  </div>
                ))}
                <Field title="What impressed them / what was special" text={e.impressed} />
                <Field title="Tips for this company" text={e.tips} />
                <Field title="Mistakes made" text={e.mistakes} />
              </article>
            );
          })}
        </section>
      )}

      {(s.mistakes_to_avoid || s.overall_advice || s.process_feedback) && (
        <section className={cx(ui.card, "space-y-4")}>
          <h2 className={ui.h2}>Overall advice</h2>
          <Field title="Biggest mistakes to avoid" text={s.mistakes_to_avoid} />
          <Field title="Advice for juniors" text={s.overall_advice} />
          <Field title={intern ? "Feedback on the internship process" : "Feedback on the placement process"} text={s.process_feedback} />
        </section>
      )}
    </div>
  );
}
