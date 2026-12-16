import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Access = {
  userId: string | null;
  email: string;
  name: string;
  allowed: boolean;
  isAdmin: boolean;
};

// Who is the current visitor and what may they do? (cached per request)
export const getAccess = cache(async (): Promise<Access> => {
  const supabase = await createClient();
  // getClaims checks the login token's signature on our own server (no trip to
  // Supabase Auth), which is much faster than getUser() on every page.
  const { data: claimData } = await supabase.auth.getClaims();
  const claims = claimData?.claims;
  if (!claims?.sub) return { userId: null, email: "", name: "", allowed: false, isAdmin: false };

  const { data } = await supabase.rpc("my_access");
  const access = (data ?? {}) as { allowed?: boolean; admin?: boolean };
  const meta = (claims.user_metadata ?? {}) as { full_name?: string; name?: string };
  return {
    userId: claims.sub,
    email: String(claims.email ?? "").toLowerCase(),
    name: meta.full_name ?? meta.name ?? "",
    allowed: !!access.allowed,
    isAdmin: !!access.admin,
  };
});

export async function requireMember(): Promise<Access> {
  const access = await getAccess();
  if (!access.userId) redirect("/login");
  if (!access.allowed) redirect("/auth/no-access");
  return access;
}

export async function requireAdmin(): Promise<Access> {
  const access = await requireMember();
  if (!access.isAdmin) redirect("/");
  return access;
}
