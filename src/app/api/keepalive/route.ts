import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Daily wake-up. Vercel calls this once a day (see vercel.json "crons").
// It runs one tiny database query so Supabase sees activity and never
// pauses the free project. It reads nothing private: the security rules
// return zero rows to a visitor who is not signed in.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set,
  // so random visitors can't trigger it.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
  const { error } = await supabase.from("batches").select("id").limit(1);

  return NextResponse.json({ ok: !error, at: new Date().toISOString() }, { status: error ? 500 : 200 });
}
