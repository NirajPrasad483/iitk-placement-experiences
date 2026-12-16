import Link from "next/link";

export default function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-bold tracking-tight text-on-accent shadow-sm shadow-indigo-500/30">
        PX
      </span>
      <span className="leading-tight">
        <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">IIT Kanpur</span>
        <span className="block text-sm font-semibold text-slate-900">Placement Experiences</span>
      </span>
    </Link>
  );
}
