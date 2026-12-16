import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Google sends the user back here after sign-in.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) return NextResponse.redirect(`${origin}/login?error=1`);

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(`${origin}/login?error=1`);

  // Is this email on the admin's list? (also records the login time)
  const { data: allowed } = await supabase.rpc("touch_login");
  return NextResponse.redirect(`${origin}${allowed ? "/" : "/auth/no-access"}`);
}
