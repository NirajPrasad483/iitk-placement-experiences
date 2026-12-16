import type { SupabaseClient } from "@supabase/supabase-js";
import type { RoundRow } from "./types";

// Make user search text safe for PostgREST filters
export function cleanSearch(q: string | undefined) {
  return (q ?? "").replace(/[,()*%\\:"'.]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
}

// Load interview rounds for many experiences at once, grouped by experience id
export async function loadRounds(supabase: SupabaseClient, experienceIds: string[]) {
  const byExp: Record<string, RoundRow[]> = {};
  if (experienceIds.length === 0) return byExp;
  const { data } = await supabase
    .from("interview_rounds")
    .select("*")
    .in("experience_id", experienceIds)
    .order("sort_order");
  for (const r of (data ?? []) as RoundRow[]) {
    (byExp[r.experience_id] ??= []).push(r);
  }
  return byExp;
}
