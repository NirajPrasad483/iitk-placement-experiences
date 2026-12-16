import Link from "next/link";
import { requireMember } from "@/lib/auth";
import NavLinks from "@/components/NavLinks";
import ThemeToggle from "@/components/ThemeToggle";
import Logo from "@/components/Logo";

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const access = await requireMember();

  const links = [
    { href: "/", label: "Experiences" },
    { href: "/companies", label: "Companies" },
    { href: "/prep", label: "Preparation" },
    { href: "/me", label: "My posts" },
    ...(access.isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];
  const initial = (access.email?.[0] ?? "?").toUpperCase();

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
          <Logo />
          <NavLinks links={links} />
          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-sm font-medium text-on-accent shadow-sm shadow-indigo-500/25 hover:bg-accent-hover"
            >
              <span aria-hidden="true" className="text-base leading-none">+</span> Share experience
            </Link>
            <ThemeToggle />
            <div className="group relative">
              <button
                type="button"
                title={access.email}
                aria-label="Account"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold text-slate-700 hover:bg-slate-200"
              >
                {initial}
              </button>
              <div className="invisible absolute right-0 top-full z-30 pt-2 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <div className="w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg shadow-slate-900/10">
                  <p className="text-xs text-slate-500">Signed in as</p>
                  <p className="truncate text-sm font-medium text-slate-900">{access.email}</p>
                  <Link href="/about" className="mt-3 block rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    About &amp; FAQ
                  </Link>
                  <form action="/auth/signout" method="post" className="mt-1">
                    <button className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
                      Sign out
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-10 pt-4 text-xs text-slate-500">
        Made by IITK students, for IITK students ·{" "}
        <Link href="/about" className="hover:text-slate-700 hover:underline">About &amp; FAQ</Link> ·{" "}
        <Link href="/privacy" className="hover:text-slate-700 hover:underline">Privacy</Link>
      </footer>
    </div>
  );
}
