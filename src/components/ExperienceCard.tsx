import Link from "next/link";
import type { FeedRow, RoundRow } from "@/lib/types";
import { roundLabel } from "@/lib/constants";
import { ui, cx, formatDate } from "@/lib/ui";
import { Difficulty, ResultBadge, Tag } from "./Badges";

// One company interview experience. Shows rounds when given.
export default function ExperienceCard({
  exp,
  rounds,
  showCompany = true,
  expanded = false,
}: {
  exp: FeedRow;
  rounds?: RoundRow[];
  showCompany?: boolean;
  expanded?: boolean;
}) {
  const author = exp.author_name ?? "Anonymous";
  const preview = rounds?.find((r) => r.questions)?.questions ?? exp.tips ?? exp.impressed ?? "";

  return (
    <article id={`exp-${exp.id}`} className={cx(ui.card, "group relative transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          {showCompany && (
            <h3 className="text-lg font-semibold tracking-tight text-slate-900">
              {exp.company_id ? (
                <Link href={`/companies/${exp.company_id}`} className="hover:text-indigo-700">
                  {exp.company_name ?? "Unknown company"}
                </Link>
              ) : (
                exp.company_name ?? "Unknown company"
              )}
            </h3>
          )}
          <p className="text-sm text-slate-600">{exp.role || "Role not mentioned"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ResultBadge result={exp.result} />
          <Difficulty value={exp.difficulty} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 text-xs">
        {exp.kind === "internship" && (
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
            Internship
          </span>
        )}
        {exp.branch && <Tag>{exp.branch}</Tag>}
        {exp.batch && <Tag>{exp.batch}</Tag>}
        {exp.degree && <Tag>{exp.degree}</Tag>}
        <Tag>{(exp.round_count || exp.num_rounds || 0) + " rounds"}</Tag>
      </div>

      {expanded ? (
        <div className="mt-4 space-y-4">
          {rounds && rounds.length > 0 && (
            <div className="space-y-3">
              {rounds.map((r, i) => (
                <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-slate-800">
                      Round {i + 1}: {roundLabel(r.round_type)}
                    </p>
                    <Difficulty value={r.difficulty} />
                  </div>
                  {r.questions && <p className="prose-text mt-2 text-sm text-slate-700">{r.questions}</p>}
                </div>
              ))}
            </div>
          )}
          <Field title="What impressed them / what was special" text={exp.impressed} />
          <Field title="Tips" text={exp.tips} />
          <Field title="Mistakes made" text={exp.mistakes} />
        </div>
      ) : (
        preview && <p className="mt-3 line-clamp-3 text-sm text-slate-700">{preview}</p>
      )}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>
          by {author}
          {exp.published_at ? ` · ${formatDate(exp.published_at)}` : ""}
        </span>
        <Link href={`/stories/${exp.submission_id}#exp-${exp.id}`} className="font-medium text-indigo-600 hover:underline">
          {expanded ? "Full story" : "Read more"} →
        </Link>
      </div>
    </article>
  );
}

export function Field({ title, text }: { title: string; text: string | null | undefined }) {
  if (!text) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
      <p className="prose-text mt-1 text-sm text-slate-800">{text}</p>
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className={cx(ui.card, "border-dashed py-14 text-center")}>
      <p className="font-medium text-slate-800">{title}</p>
      {children && <div className="mt-2 text-sm text-slate-500">{children}</div>}
    </div>
  );
}
