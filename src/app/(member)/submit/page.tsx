import { createClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/auth";
import type { Company, SubmissionInput } from "@/lib/types";
import { kindOf } from "@/lib/constants";
import SubmissionForm from "./SubmissionForm";

type Loaded = {
  id: string; status: string; anonymous: boolean; branch: string | null; degree: string | null; batch: string | null;
  final_company_id: string | null; final_role: string | null; job_location: string | null; ctc_range: string | null;
  is_ppo: boolean | null; campus: "on" | "off" | null; ppo_work: string | null; ppo_extra: string | null;
  ppo_mentor: string | null; ppo_culture: string | null; ppo_advice: string | null; prep_months: string | null;
  mistakes_to_avoid: string | null; overall_advice: string | null; process_feedback: string | null;
  submission_authors: { name: string | null } | null;
  role_preps: { role: string; topics: string | null; resources: string | null; sort_order: number }[];
  company_experiences: {
    id: string; company_id: string | null; role: string | null; result: string; impressed: string | null;
    tips: string | null; mistakes: string | null; difficulty: number | null; sort_order: number;
    interview_rounds: { round_type: string; questions: string | null; difficulty: number | null; sort_order: number }[];
  }[];
};

const s = (v: string | null | undefined) => v ?? "";

export default async function SubmitPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const access = await requireMember();
  const kind = kindOf((await searchParams).kind);
  const supabase = await createClient();

  const [{ data: existing }, { data: batches }, { data: companies }] = await Promise.all([
    supabase
      .from("submissions")
      .select("*, submission_authors(name), role_preps(*), company_experiences(*, interview_rounds(*))")
      .eq("author_id", access.userId!)
      .eq("kind", kind)
      .maybeSingle(),
    supabase.from("batches").select("name").eq("active", true).order("sort_order", { ascending: false }),
    supabase
      .from("companies")
      .select("id,name,status")
      .or(`status.eq.approved,created_by.eq.${access.userId}`)
      .order("name")
      .limit(5000),
  ]);

  const e = existing as Loaded | null;

  const initial: SubmissionInput = {
    kind,
    display_name: s(e?.submission_authors?.name) || access.name,
    anonymous: e?.anonymous ?? false,
    branch: s(e?.branch),
    degree: s(e?.degree),
    batch: s(e?.batch),
    final_company_id: s(e?.final_company_id),
    final_role: s(e?.final_role),
    job_location: s(e?.job_location),
    ctc_range: s(e?.ctc_range),
    is_ppo: e?.is_ppo ?? null,
    campus: e?.campus ?? "",
    ppo_work: s(e?.ppo_work),
    ppo_extra: s(e?.ppo_extra),
    ppo_mentor: s(e?.ppo_mentor),
    ppo_culture: s(e?.ppo_culture),
    ppo_advice: s(e?.ppo_advice),
    prep_months: s(e?.prep_months),
    role_preps: [...(e?.role_preps ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((p) => ({ role: p.role, topics: s(p.topics), resources: s(p.resources) })),
    experiences: [...(e?.company_experiences ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((x) => ({
        key: x.id,
        company_id: s(x.company_id),
        role: s(x.role),
        result: x.result,
        impressed: s(x.impressed),
        tips: s(x.tips),
        mistakes: s(x.mistakes),
        difficulty: x.difficulty ? String(x.difficulty) : "",
        rounds: [...x.interview_rounds]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((r) => ({ round_type: r.round_type, questions: s(r.questions), difficulty: r.difficulty ? String(r.difficulty) : "" })),
      })),
    mistakes_to_avoid: s(e?.mistakes_to_avoid),
    overall_advice: s(e?.overall_advice),
    process_feedback: s(e?.process_feedback),
  };

  return (
    <SubmissionForm
      key={kind}
      initial={initial}
      status={e?.status ?? null}
      submissionId={e?.id ?? null}
      batches={(batches ?? []).map((b: { name: string }) => b.name)}
      companies={(companies ?? []) as Company[]}
    />
  );
}
