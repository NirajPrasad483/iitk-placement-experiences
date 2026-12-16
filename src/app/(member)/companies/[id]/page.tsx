import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadRounds } from "@/lib/queries";
import type { FeedRow } from "@/lib/types";
import { ui } from "@/lib/ui";
import ExperienceCard, { EmptyState } from "@/components/ExperienceCard";

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: company } = await supabase.from("companies").select("id,name").eq("id", id).maybeSingle();
  if (!company) notFound();

  const { data } = await supabase
    .from("experience_feed")
    .select("*")
    .eq("company_id", id)
    .order("published_at", { ascending: false });
  const rows = (data ?? []) as FeedRow[];
  const rounds = await loadRounds(supabase, rows.map((r) => r.id));
  const selected = rows.filter((r) => r.result === "selected").length;
  const withDiff = rows.filter((r) => r.difficulty);
  const avgDiff = withDiff.length
    ? (withDiff.reduce((s, r) => s + (r.difficulty ?? 0), 0) / withDiff.length).toFixed(1)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/companies" className="text-sm text-indigo-600 hover:underline">← All companies</Link>
        <h1 className={`${ui.h1} mt-2`}>{company.name}</h1>
        <p className="mt-1 text-sm text-slate-600">
          {rows.length} experience{rows.length === 1 ? "" : "s"} · {selected} selected
          {avgDiff && ` · average difficulty ${avgDiff} / 5`}
        </p>
      </div>

      {rows.length === 0 ? (
        <EmptyState title="No experiences for this company yet">
          Interviewed here? <Link href="/submit" className="text-indigo-600 hover:underline">Share your experience</Link>.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {rows.map((r) => (
            <ExperienceCard key={r.id} exp={r} rounds={rounds[r.id]} showCompany={false} expanded />
          ))}
        </div>
      )}
    </div>
  );
}
