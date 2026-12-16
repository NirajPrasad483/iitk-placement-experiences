import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import LoginButton from "./LoginButton";
import ThemeToggle from "@/components/ThemeToggle";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const access = await getAccess();
  if (access.userId) redirect(access.allowed ? "/" : "/auth/no-access");
  const { error } = await searchParams;

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-lg font-bold text-on-accent shadow-lg shadow-indigo-500/30">
            PX
          </span>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
          <p className="text-center text-sm font-medium text-indigo-600">IIT Kanpur</p>
          <h1 className="mt-1 text-center text-2xl font-semibold tracking-tight text-slate-900">Placement Experiences</h1>
          <p className="mt-3 text-center text-sm leading-6 text-slate-600">
            Interview stories, questions and prep tips shared by your seniors. Only people added by the admins can sign in.
          </p>
          {error && (
            <p className="mt-5 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">Sign-in failed. Please try again.</p>
          )}
          <div className="mt-7">
            <LoginButton />
          </div>
          <p className="mt-4 text-center text-xs text-slate-500">Use the Google account you gave to the admins.</p>
        </div>
        <p className="mt-6 text-center text-xs text-slate-500">
          <a href="/about" className="hover:text-slate-700 hover:underline">About &amp; FAQ</a>
          <span className="mx-2">·</span>
          <a href="/privacy" className="hover:text-slate-700 hover:underline">Privacy policy</a>
        </p>
      </div>
    </main>
  );
}
