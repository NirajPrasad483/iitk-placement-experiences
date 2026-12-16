import { redirect } from "next/navigation";
import { getAccess } from "@/lib/auth";
import { ui, cx } from "@/lib/ui";
import ThemeToggle from "@/components/ThemeToggle";

export default async function NoAccessPage() {
  const access = await getAccess();
  if (!access.userId) redirect("/login");
  if (access.allowed) redirect("/");

  return (
    <main className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-900/5">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">You don&apos;t have access yet</h1>
        <p className="mt-3 text-sm text-slate-600">
          You signed in as <span className="font-medium text-slate-900">{access.email}</span>.
        </p>
        <p className="mt-2 text-sm text-slate-600">
          This email is not on the members list. Ask an admin to add it, or sign in with the
          Google account you gave them.
        </p>
        <form action="/auth/signout" method="post" className="mt-6">
          <button className={cx(ui.btn, ui.secondary, "w-full")}>Sign out and try another account</button>
        </form>
      </div>
    </main>
  );
}
