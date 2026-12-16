import { requireAdmin } from "@/lib/auth";
import NavLinks from "@/components/NavLinks";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-3">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Admin</h1>
        <NavLinks
          links={[
            { href: "/admin/overview", label: "Overview" },
            { href: "/admin/posts", label: "Posts" },
            { href: "/admin/emails", label: "Members" },
            { href: "/admin/companies", label: "Companies" },
            { href: "/admin/batches", label: "Batches" },
            { href: "/admin/settings", label: "Settings" },
          ]}
        />
      </div>
      {children}
    </div>
  );
}
