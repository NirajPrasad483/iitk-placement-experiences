"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { BRANCHES, CTC_RANGES, DEGREES, PREP_ROLES, RESULTS, ROUND_TYPES, STIPEND_RANGES } from "@/lib/constants";
import type { Company, ExperienceInput, Kind, SubmissionInput } from "@/lib/types";
import { ui, cx } from "@/lib/ui";
import CompanyPicker from "@/components/CompanyPicker";
import { StatusBadge } from "@/components/Badges";

type StepId = "basic" | "outcome" | "ppo" | "prep" | "interviews" | "advice";
// Steps of the form. Placement and internship posts use the same steps with
// different wording. The "ppo" step is "PPO details" for placements (only if
// the offer was a PPO) and "Internship experience" for internships (always).
function stepsFor(kind: Kind): { id: StepId; title: string }[] {
  const intern = kind === "internship";
  return [
    { id: "basic", title: "Basic info" },
    { id: "outcome", title: intern ? "Internship outcome" : "Placement outcome" },
    { id: "ppo", title: intern ? "Internship experience" : "PPO details" },
    { id: "prep", title: "Preparation" },
    { id: "interviews", title: "Interview experiences" },
    { id: "advice", title: "Overall advice" },
  ];
}

let keyCounter = 0;
const newKey = () => `new-${Date.now()}-${keyCounter++}`;

function emptyExperience(): ExperienceInput {
  return {
    key: newKey(),
    company_id: "",
    role: "",
    result: "unknown",
    impressed: "",
    tips: "",
    mistakes: "",
    difficulty: "",
    rounds: [{ round_type: "technical", questions: "", difficulty: "" }],
  };
}

// Same checks as the database does before publishing
function findProblems(f: SubmissionInput): { step: StepId; msg: string }[] {
  const p: { step: StepId; msg: string }[] = [];
  if (!f.display_name.trim()) p.push({ step: "basic", msg: "Your name" });
  if (!f.branch) p.push({ step: "basic", msg: "Branch" });
  if (!f.batch) p.push({ step: "basic", msg: "Batch" });
  const intern = f.kind === "internship";
  if (!f.final_company_id) p.push({ step: "outcome", msg: intern ? "Company you interned at" : "Company you got placed in" });
  if (!intern && f.is_ppo === null) p.push({ step: "outcome", msg: "Was it a PPO?" });
  if (!f.campus) p.push({ step: "outcome", msg: "On-campus or off-campus" });
  if (f.experiences.length === 0) p.push({ step: "interviews", msg: "At least one company interview" });
  f.experiences.forEach((e, i) => {
    if (!e.company_id) p.push({ step: "interviews", msg: `Company name in interview block ${i + 1}` });
  });
  return p;
}

export default function SubmissionForm({
  initial,
  status,
  submissionId,
  batches,
  companies: initialCompanies,
}: {
  initial: SubmissionInput;
  status: string | null;
  submissionId: string | null;
  batches: string[];
  companies: Company[];
}) {
  const router = useRouter();
  const [form, setForm] = useState<SubmissionInput>(initial);
  const [companies, setCompanies] = useState<Company[]>(initialCompanies);
  const [step, setStep] = useState<StepId>("basic");
  const [saving, setSaving] = useState<"" | "draft" | "publish">("");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [triedPublish, setTriedPublish] = useState(false);

  const intern = form.kind === "internship";
  const steps = useMemo(
    () => stepsFor(form.kind).filter((s) => s.id !== "ppo" || form.kind === "internship" || form.is_ppo === true),
    [form.kind, form.is_ppo]
  );
  const stepIndex = Math.max(0, steps.findIndex((s) => s.id === step));
  const isLast = stepIndex === steps.length - 1;
  const alreadyLive = status === "published";
  const problems = findProblems(form);
  const stepTitle = `${stepIndex + 1}. ${steps[stepIndex]?.title ?? ""}`;

  // Warn before closing the tab with unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  function update<K extends keyof SubmissionInput>(key: K, value: SubmissionInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
  }
  function updateExp(i: number, patch: Partial<ExperienceInput>) {
    setForm((f) => ({ ...f, experiences: f.experiences.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
    setDirty(true);
  }
  function addCompany(c: Company) {
    setCompanies((list) => (list.some((x) => x.id === c.id) ? list : [...list, c].sort((a, b) => a.name.localeCompare(b.name))));
  }
  function go(to: StepId) {
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(publish: boolean) {
    setMessage(null);
    if (publish) {
      setTriedPublish(true);
      if (problems.length > 0) {
        setMessage({ kind: "error", text: "Please fill: " + problems.map((p) => p.msg).join(", ") });
        go(problems[0].step);
        return;
      }
    }
    setSaving(publish ? "publish" : "draft");
    const payload = {
      ...form,
      experiences: form.experiences.map(({ key: _key, ...rest }) => rest),
      // Placement: if PPO is "No", don't keep old PPO answers. Internship: always keep them.
      ...(form.kind === "internship" || form.is_ppo === true
        ? {}
        : { ppo_work: "", ppo_extra: "", ppo_mentor: "", ppo_culture: "", ppo_advice: "" }),
    };
    const supabase = createClient();
    const { data, error } = await supabase.rpc("save_submission", { p_payload: payload, p_publish: publish });
    setSaving("");
    if (error) {
      setMessage({ kind: "error", text: error.message });
      return;
    }
    setDirty(false);
    if (publish) {
      router.push(`/stories/${data}`);
      router.refresh();
    } else {
      setMessage({ kind: "ok", text: "Saved. You can come back and finish anytime." });
      router.refresh();
    }
  }

  const hint = (stepId: StepId) => triedPublish && problems.some((p) => p.step === stepId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className={ui.h1}>
            {submissionId ? "Edit your" : "Share your"} {intern ? "internship" : "placement"} experience
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Only fields marked * are required. Write whatever you remember - every detail helps juniors.
          </p>
        </div>
        {status && <StatusBadge status={status} />}
      </div>

      {/* Placement / Internship switch. Each is its own post. Plain links (full page load),
          so the browser warns about unsaved changes before leaving. */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {(["placement", "internship"] as const).map((k) => (
            <a
              key={k}
              href={`/submit?kind=${k}`}
              className={cx(
                "rounded-lg px-4 py-1.5 text-sm font-medium",
                form.kind === k ? "bg-accent text-on-accent" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {k === "placement" ? "Placement" : "Internship"}
            </a>
          ))}
        </div>
        <p className="text-xs text-slate-500">You can write one placement post and one internship post.</p>
      </div>

      {/* Step bar */}
      <ol className="flex flex-wrap gap-2">
        {steps.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => go(s.id)}
              className={cx(
                "rounded-full border px-3 py-1 text-xs font-medium",
                s.id === step
                  ? "border-accent bg-accent text-on-accent"
                  : hint(s.id)
                    ? "border-red-300 bg-red-50 text-red-700"
                    : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
              )}
            >
              {i + 1}. {s.title}
            </button>
          </li>
        ))}
      </ol>

      {message && (
        <div className={cx("rounded-lg px-4 py-3 text-sm", message.kind === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700")}>
          {message.text}
        </div>
      )}

      <div className={cx(ui.card, "space-y-5")}>
        {step === "basic" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            <div>
              <label className={ui.label}>Your name *</label>
              <input value={form.display_name} onChange={(e) => update("display_name", e.target.value)} className={ui.input} />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className={ui.label}>Branch *</label>
                <select value={form.branch} onChange={(e) => update("branch", e.target.value)} className={ui.input}>
                  <option value="">Select...</option>
                  {BRANCHES.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                </select>
              </div>
              <div>
                <label className={ui.label}>Degree</label>
                <select value={form.degree} onChange={(e) => update("degree", e.target.value)} className={ui.input}>
                  <option value="">Select...</option>
                  {DEGREES.map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className={ui.label}>Batch *</label>
                <select value={form.batch} onChange={(e) => update("batch", e.target.value)} className={ui.input}>
                  <option value="">Select...</option>
                  {batches.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className={ui.label}>How should your name appear to juniors? *</label>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {[
                  { v: false, t: "Show my name", d: "Juniors can see who wrote it." },
                  { v: true, t: "Post anonymously", d: "Juniors see “Anonymous”. Only admins see your name." },
                ].map((o) => (
                  <label
                    key={String(o.v)}
                    className={cx(
                      "cursor-pointer rounded-lg border p-3 text-sm",
                      form.anonymous === o.v ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    <input type="radio" className="sr-only" checked={form.anonymous === o.v} onChange={() => update("anonymous", o.v)} />
                    <span className="font-medium text-slate-900">{o.t}</span>
                    <span className="mt-0.5 block text-slate-500">{o.d}</span>
                  </label>
                ))}
              </div>
            </div>
          </>
        )}

        {step === "outcome" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            <div>
              <label className={ui.label}>{intern ? "Company you interned at *" : "Company you got placed in *"}</label>
              <CompanyPicker
                companies={companies}
                value={form.final_company_id}
                onChange={(id) => update("final_company_id", id)}
                onAdded={addCompany}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={ui.label}>Role</label>
                <input value={form.final_role} onChange={(e) => update("final_role", e.target.value)} placeholder="e.g. SDE, Data Analyst, Quant" className={ui.input} />
              </div>
              <div>
                <label className={ui.label}>{intern ? "Internship location" : "Job location"}</label>
                <input value={form.job_location} onChange={(e) => update("job_location", e.target.value)} placeholder="e.g. Bengaluru" className={ui.input} />
              </div>
            </div>
            <div>
              <label className={ui.label}>{intern ? "Stipend (optional)" : "CTC range (optional)"}</label>
              <select value={form.ctc_range} onChange={(e) => update("ctc_range", e.target.value)} className={cx(ui.input, "sm:max-w-xs")}>
                <option value="">Select...</option>
                {(intern ? STIPEND_RANGES : CTC_RANGES).map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={ui.label}>
                  {intern ? "Did you get a PPO from this internship?" : "Was this offer a PPO (from your internship)? *"}
                </label>
                <div className="mt-1 flex flex-wrap gap-2">
                  {(intern
                    ? [{ v: true, t: "Yes" }, { v: false, t: "No" }, { v: null, t: "Not yet / don't know" }]
                    : [{ v: true, t: "Yes, PPO" }, { v: false, t: "No" }]
                  ).map((o) => (
                    <button
                      type="button"
                      key={o.t}
                      onClick={() => update("is_ppo", o.v)}
                      className={cx(ui.btn, form.is_ppo === o.v ? ui.primary : ui.secondary)}
                    >
                      {o.t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className={ui.label}>On-campus or off-campus? *</label>
                <div className="mt-1 flex gap-2">
                  {[{ v: "on" as const, t: "On-campus" }, { v: "off" as const, t: "Off-campus" }].map((o) => (
                    <button
                      type="button"
                      key={o.v}
                      onClick={() => update("campus", o.v)}
                      className={cx(ui.btn, form.campus === o.v ? ui.primary : ui.secondary)}
                    >
                      {o.t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {step === "ppo" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            <p className="text-sm text-slate-500">This helps juniors who go to the same company as interns.</p>
            {(
              [
                ["ppo_work", "What did you work on during your internship?"],
                ["ppo_extra", intern ? "What helped you do well (or get a PPO)?" : "What did you do that was unique or extra, which helped you get the PPO?"],
                ["ppo_mentor", "How was your relationship with your mentor / manager?"],
                ["ppo_culture", "Company culture and work-life balance"],
                ["ppo_advice", "Advice for juniors going there as interns"],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className={ui.label}>{label}</label>
                <textarea value={form[k]} onChange={(e) => update(k, e.target.value)} className={ui.textarea} />
              </div>
            ))}
          </>
        )}

        {step === "prep" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            <p className="text-sm text-slate-500">Tick the roles you prepared for, then write topics and resources for each.</p>
            <div className="flex flex-wrap gap-2">
              {PREP_ROLES.map((r) => {
                const on = form.role_preps.some((p) => p.role === r.role);
                return (
                  <button
                    type="button"
                    key={r.role}
                    onClick={() =>
                      update(
                        "role_preps",
                        on
                          ? form.role_preps.filter((p) => p.role !== r.role)
                          : [...form.role_preps, { role: r.role, topics: "", resources: "" }]
                      )
                    }
                    className={cx("rounded-full border px-3 py-1 text-sm", on ? "border-accent bg-accent text-on-accent" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50")}
                  >
                    {on ? "✓ " : "+ "}
                    {r.role}
                  </button>
                );
              })}
            </div>
            {form.role_preps.map((p, i) => {
              const meta = PREP_ROLES.find((r) => r.role === p.role);
              const set = (patch: Partial<typeof p>) =>
                update("role_preps", form.role_preps.map((x, j) => (j === i ? { ...x, ...patch } : x)));
              return (
                <div key={p.role} className="space-y-3 rounded-lg border border-slate-200 p-4">
                  <p className="font-medium text-slate-900">{p.role}</p>
                  <div>
                    <label className={ui.label}>Topics I studied</label>
                    <textarea value={p.topics} onChange={(e) => set({ topics: e.target.value })} placeholder={meta?.hint} className={ui.textarea} />
                  </div>
                  <div>
                    <label className={ui.label}>Resources I used</label>
                    <textarea value={p.resources} onChange={(e) => set({ resources: e.target.value })} placeholder="Striver sheet, YouTube channels, courses, books..." className={ui.textarea} />
                  </div>
                </div>
              );
            })}
            <div>
              <label className={ui.label}>How many months did you prepare? (optional)</label>
              <input value={form.prep_months} onChange={(e) => update("prep_months", e.target.value)} placeholder="e.g. 4" className={cx(ui.input, "sm:max-w-xs")} />
            </div>
          </>
        )}

        {step === "interviews" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            <p className="text-sm text-slate-500">
              Add one block for every company you interviewed with - selected or not. Rejections help juniors too.
            </p>
            {form.experiences.length === 0 && (
              <p className="rounded-lg bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">No companies added yet.</p>
            )}
            {form.experiences.map((exp, i) => (
              <div key={exp.key} className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-slate-900">Company {i + 1}</p>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Remove this company block?"))
                        update("experiences", form.experiences.filter((_, j) => j !== i));
                    }}
                    className="text-sm text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
                <div>
                  <label className={ui.label}>Company name *</label>
                  <CompanyPicker companies={companies} value={exp.company_id} onChange={(id) => updateExp(i, { company_id: id })} onAdded={addCompany} />
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={ui.label}>Role</label>
                    <input value={exp.role} onChange={(e) => updateExp(i, { role: e.target.value })} placeholder="e.g. SDE" className={ui.input} />
                  </div>
                  <div>
                    <label className={ui.label}>Result</label>
                    <select value={exp.result} onChange={(e) => updateExp(i, { result: e.target.value })} className={ui.input}>
                      {RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={ui.label}>Overall difficulty</label>
                    <DifficultySelect value={exp.difficulty} onChange={(v) => updateExp(i, { difficulty: v })} />
                  </div>
                </div>

                <div className="space-y-3">
                  <p className="text-sm font-medium text-slate-700">Interview rounds</p>
                  {exp.rounds.map((r, ri) => {
                    const setRound = (patch: Partial<typeof r>) =>
                      updateExp(i, { rounds: exp.rounds.map((x, j) => (j === ri ? { ...x, ...patch } : x)) });
                    return (
                      <div key={ri} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-sm font-medium text-slate-600">Round {ri + 1}</span>
                          <select value={r.round_type} onChange={(e) => setRound({ round_type: e.target.value })} className={cx(ui.input, "w-auto")}>
                            {ROUND_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </select>
                          <div className="w-40">
                            <DifficultySelect value={r.difficulty} onChange={(v) => setRound({ difficulty: v })} />
                          </div>
                          <button
                            type="button"
                            onClick={() => updateExp(i, { rounds: exp.rounds.filter((_, j) => j !== ri) })}
                            className="ml-auto text-xs text-red-600 hover:underline"
                          >
                            Remove round
                          </button>
                        </div>
                        <textarea
                          value={r.questions}
                          onChange={(e) => setRound({ questions: e.target.value })}
                          placeholder="Questions asked, what they focused on, how it went..."
                          className={ui.textarea}
                        />
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => updateExp(i, { rounds: [...exp.rounds, { round_type: "technical", questions: "", difficulty: "" }] })}
                    className={cx(ui.btn, ui.secondary, "text-xs")}
                  >
                    + Add round
                  </button>
                </div>

                <div>
                  <label className={ui.label}>What was special about this company? What could impress them?</label>
                  <textarea value={exp.impressed} onChange={(e) => updateExp(i, { impressed: e.target.value })} className={ui.textarea} />
                </div>
                <div>
                  <label className={ui.label}>Tips and advice for this company</label>
                  <textarea value={exp.tips} onChange={(e) => updateExp(i, { tips: e.target.value })} className={ui.textarea} />
                </div>
                <div>
                  <label className={ui.label}>Mistakes you made</label>
                  <textarea value={exp.mistakes} onChange={(e) => updateExp(i, { mistakes: e.target.value })} className={ui.textarea} />
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => update("experiences", [...form.experiences, emptyExperience()])}
              className={cx(ui.btn, ui.secondary, "w-full border-dashed py-3")}
            >
              + Add {form.experiences.length ? "another" : "a"} company
            </button>
            <p className={ui.help}>Please don&apos;t paste exact confidential test papers or anything covered by an NDA.</p>
          </>
        )}

        {step === "advice" && (
          <>
            <h2 className={ui.h2}>{stepTitle}</h2>
            {(
              [
                ["mistakes_to_avoid", "Biggest mistakes juniors should avoid"],
                ["overall_advice", "Your overall advice for juniors"],
                ["process_feedback", intern ? "Feedback on the internship process (optional)" : "Feedback on the placement process (optional)"],
              ] as const
            ).map(([k, label]) => (
              <div key={k}>
                <label className={ui.label}>{label}</label>
                <textarea value={form[k]} onChange={(e) => update(k, e.target.value)} className={ui.textarea} />
              </div>
            ))}
          </>
        )}
      </div>

      {/* Bottom bar */}
      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur">
        <button type="button" disabled={stepIndex === 0} onClick={() => go(steps[stepIndex - 1].id)} className={cx(ui.btn, ui.secondary)}>
          ← Back
        </button>
        {!alreadyLive && (
          <button type="button" disabled={!!saving} onClick={() => save(false)} className={cx(ui.btn, ui.ghost)}>
            {saving === "draft" ? "Saving..." : "Save draft"}
          </button>
        )}
        {dirty && <span className="text-xs text-slate-400">Unsaved changes</span>}
        <div className="ml-auto flex gap-2">
          {!isLast && (
            <button type="button" onClick={() => go(steps[stepIndex + 1].id)} className={cx(ui.btn, alreadyLive ? ui.secondary : ui.primary)}>
              Next →
            </button>
          )}
          {(isLast || alreadyLive) && (
            <button type="button" disabled={!!saving} onClick={() => save(true)} className={cx(ui.btn, ui.primary)}>
              {saving === "publish" ? "Saving..." : alreadyLive ? "Save changes" : "Submit"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function DifficultySelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={ui.input}>
      <option value="">Difficulty...</option>
      <option value="1">1 - Easy</option>
      <option value="2">2</option>
      <option value="3">3 - Medium</option>
      <option value="4">4</option>
      <option value="5">5 - Very hard</option>
    </select>
  );
}
