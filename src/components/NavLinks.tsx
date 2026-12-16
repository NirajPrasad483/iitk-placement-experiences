"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/ui";

export default function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="-mx-1 flex max-w-full gap-1 overflow-x-auto px-1">
      {links.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={cx(
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm transition",
              active ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            )}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
