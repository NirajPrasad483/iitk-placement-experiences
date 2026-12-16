import { createClient } from "@/lib/supabase/server";
import { getAccess } from "@/lib/auth";
import { ui, cx, formatDate } from "@/lib/ui";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import ConfirmButton from "@/components/ConfirmButton";
import { addEmails, removeEmail, setEmailRole } from "../actions";

type Row = { email: string; role: string; added_by: string | null; created_at: string; last_login_at: string | null };

export default async function EmailsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; msg?: string; err?: string }>;
}) {
  const sp = await searchParams;
  const me = await getAccess();
  const supabase = await createClient();
  const { data } = await supabase.from("allowed_emails").select("*").order("role").order("email");
  const q = (sp.q ?? "").toLowerCase().trim();
  const all = (data ?? []) as Row[];
  const rows = all.filter((r) => !q || r.email.includes(q));

  return (
    <div className="space-y-6">
      <Flash msg={sp.msg} err={sp.err} />

      <form action={addEmails} className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Add people</h2>
        <p className="text-sm text-slate-500">
          Paste one email per line (or separated by commas), or upload a CSV/TXT file. The email's domain must also be listed in Admin → Settings (e.g. iitk.ac.in, gmail.com).
        </p>
        <textarea name="emails" placeholder={"student1@iitk.ac.in\nstudent2@gmail.com"} className={ui.textarea} />
        <div className="flex flex-wrap items-center gap-3">
          <input type="file" name="file" accept=".csv,.txt" className="text-sm" />
          <select name="role" className={cx(ui.input, "w-auto")}>
            <option value="member">as Members</option>
            <option value="admin">as Admins</option>
          </select>
          <SubmitButton className={cx(ui.btn, ui.primary)}>Add</SubmitButton>
        </div>
      </form>

      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {all.length} people · {all.filter((r) => r.role === "admin").length} admins · {all.filter((r) => r.last_login_at).length} have logged in
        </p>
        <form className="flex gap-2">
          <input name="q" defaultValue={sp.q} placeholder="Search email" className={cx(ui.input, "w-64")} />
          <button className={cx(ui.btn, ui.secondary)}>Search</button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Role</th>
              <th className="px-3 py-2">Added</th>
              <th className="px-3 py-2">Last login</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => {
              const isMe = r.email === me.email;
              return (
                <tr key={r.email}>
                  <td className="px-3 py-2 font-medium">{r.email}{isMe && <span className="ml-1 text-xs text-slate-400">(you)</span>}</td>
                  <td className="px-3 py-2">
                    <span className={cx(ui.badge, r.role === "admin" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600")}>{r.role}</span>
                  </td>
                  <td className="px-3 py-2 text-slate-500">{formatDate(r.created_at)}{r.added_by && r.added_by !== "seed" ? ` by ${r.added_by}` : ""}</td>
                  <td className="px-3 py-2 text-slate-500">{r.last_login_at ? formatDate(r.last_login_at) : "Never"}</td>
                  <td className="px-3 py-2">
                    {!isMe && (
                      <div className="flex justify-end gap-2">
                        <form action={setEmailRole}>
                          <input type="hidden" name="email" value={r.email} />
                          <input type="hidden" name="role" value={r.role === "admin" ? "member" : "admin"} />
                          <SubmitButton className={cx(ui.btn, ui.secondary, "px-2 py-1 text-xs")}>
                            {r.role === "admin" ? "Make member" : "Make admin"}
                          </SubmitButton>
                        </form>
                        <form action={removeEmail}>
                          <input type="hidden" name="email" value={r.email} />
                          <ConfirmButton message={`Remove ${r.email}? They will lose access immediately.`} className={cx(ui.btn, ui.ghost, "px-2 py-1 text-xs text-red-600")}>
                            Remove
                          </ConfirmButton>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
