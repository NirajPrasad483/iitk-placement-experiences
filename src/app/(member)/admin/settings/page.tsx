import { createClient } from "@/lib/supabase/server";
import { ui, cx } from "@/lib/ui";
import Flash from "@/components/Flash";
import SubmitButton from "@/components/SubmitButton";
import { saveSettings } from "../actions";

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ msg?: string; err?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("key,value");
  const map = Object.fromEntries(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
  const requireApproval = map.require_approval === true;
  const domains = Array.isArray(map.allowed_domains) ? (map.allowed_domains as string[]) : ["iitk.ac.in"];

  return (
    <form action={saveSettings} className="max-w-xl space-y-6">
      <Flash msg={sp.msg} err={sp.err} />
      <div className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Approval</h2>
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="require_approval" defaultChecked={requireApproval} className="mt-1 h-4 w-4" />
          <span>
            <span className="font-medium text-slate-900">Require admin approval for new posts</span>
            <span className="block text-slate-500">
              Off (recommended): posts go live right away, and admins can hide them later. On: new posts wait in
              Admin → Posts until approved.
            </span>
          </span>
        </label>
      </div>
      <div className={cx(ui.card, "space-y-3")}>
        <h2 className={ui.h2}>Allowed email domains</h2>
        <p className="text-sm text-slate-500">
          Only emails ending with these domains can sign in (they must also be on the Members list). Separate with commas.
          Later you can add e.g. <code>iitb.ac.in</code>.
        </p>
        <input name="domains" defaultValue={domains.join(", ")} className={ui.input} />
      </div>
      <SubmitButton className={cx(ui.btn, ui.primary)}>Save settings</SubmitButton>
    </form>
  );
}
