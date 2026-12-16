"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";

// Every admin action: check admin -> do it -> go back with a message.
// (The database ALSO checks admin rights, so these are double-protected.)

function back(path: string, msg: string, isError = false): never {
  revalidatePath("/", "layout");
  redirect(`${path}?${isError ? "err" : "msg"}=${encodeURIComponent(msg)}`);
}

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function readList(fd: FormData, textKey: string, fileKey: string) {
  let raw = str(fd, textKey);
  const file = fd.get(fileKey);
  if (file && typeof file !== "string" && file.size > 0) raw += "\n" + (await file.text());
  // split on new lines, commas, semicolons; drop a header like "email" or "name"
  return raw
    .split(/[\n,;\t]+/)
    .map((x) => x.replace(/^"|"$/g, "").trim())
    .filter((x) => x && !["email", "emails", "name", "company", "company name"].includes(x.toLowerCase()));
}

/* ---------------- Emails ---------------- */

export async function addEmails(fd: FormData) {
  await requireAdmin();
  const role = str(fd, "role") === "admin" ? "admin" : "member";
  const list = await readList(fd, "emails", "file");
  if (list.length === 0) back("/admin/emails", "Paste at least one email.", true);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_add_emails", { p_emails: list, p_role: role });
  if (error) back("/admin/emails", error.message, true);
  const added = Number(data ?? 0);
  back("/admin/emails", `Added ${added} new email${added === 1 ? "" : "s"}` + (list.length > added ? ` (${list.length - added} were already there or invalid).` : "."));
}

export async function removeEmail(fd: FormData) {
  const me = await requireAdmin();
  const email = str(fd, "email");
  if (email === me.email) back("/admin/emails", "You can't remove yourself.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("allowed_emails").delete().eq("email", email);
  if (error) back("/admin/emails", error.message, true);
  back("/admin/emails", `Removed ${email}.`);
}

export async function setEmailRole(fd: FormData) {
  const me = await requireAdmin();
  const email = str(fd, "email");
  const role = str(fd, "role") === "admin" ? "admin" : "member";
  if (email === me.email && role !== "admin") back("/admin/emails", "You can't remove your own admin rights.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("allowed_emails").update({ role }).eq("email", email);
  if (error) back("/admin/emails", error.message, true);
  back("/admin/emails", `${email} is now ${role === "admin" ? "an admin" : "a member"}.`);
}

/* ---------------- Companies ---------------- */

export async function importCompanies(fd: FormData) {
  await requireAdmin();
  const list = await readList(fd, "names", "file");
  if (list.length === 0) back("/admin/companies", "Paste at least one company name.", true);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_import_companies", { p_names: list });
  if (error) back("/admin/companies", error.message, true);
  back("/admin/companies", `Imported ${Number(data ?? 0)} new companies (duplicates skipped).`);
}

export async function approveCompany(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("companies").update({ status: "approved" }).eq("id", str(fd, "id"));
  if (error) back("/admin/companies", error.message, true);
  back("/admin/companies", "Company approved.");
}

export async function renameCompany(fd: FormData) {
  await requireAdmin();
  const name = str(fd, "name").replace(/\s+/g, " ");
  if (name.length < 2) back("/admin/companies", "Name is too short.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("companies").update({ name }).eq("id", str(fd, "id"));
  if (error) back("/admin/companies", error.code === "23505" ? `"${name}" already exists. Use Merge instead.` : error.message, true);
  back("/admin/companies", `Renamed to ${name}.`);
}

export async function mergeCompany(fd: FormData) {
  await requireAdmin();
  const from = str(fd, "id");
  const into = str(fd, "into");
  if (!into) back("/admin/companies", "Choose the company to merge into.", true);
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_merge_companies", { p_from: from, p_into: into });
  if (error) back("/admin/companies", error.message, true);
  back("/admin/companies", "Merged. All experiences now point to the chosen company.");
}

export async function deleteCompany(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const supabase = await createClient();
  const [{ count: a }, { count: b }] = await Promise.all([
    supabase.from("company_experiences").select("id", { count: "exact", head: true }).eq("company_id", id),
    supabase.from("submissions").select("id", { count: "exact", head: true }).eq("final_company_id", id),
  ]);
  if ((a ?? 0) + (b ?? 0) > 0) back("/admin/companies", "This company is used in posts. Merge it into another company instead.", true);
  const { error } = await supabase.from("companies").delete().eq("id", id);
  if (error) back("/admin/companies", error.message, true);
  back("/admin/companies", "Company deleted.");
}

/* ---------------- Posts ---------------- */

export async function setPostStatus(fd: FormData) {
  await requireAdmin();
  const status = str(fd, "status");
  if (!["published", "hidden", "pending"].includes(status)) back("/admin/posts", "Bad status.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("submissions").update({ status }).eq("id", str(fd, "id"));
  const to = str(fd, "back") || "/admin/posts";
  if (error) back(to, error.message, true);
  back(to, status === "published" ? "Post is live." : status === "hidden" ? "Post hidden." : "Post moved to pending.");
}

export async function deletePost(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("submissions").delete().eq("id", str(fd, "id"));
  const to = str(fd, "back") || "/admin/posts";
  if (error) back(to, error.message, true);
  back(to, "Post deleted.");
}

export async function resolveReport(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("reports").update({ resolved: true }).eq("id", str(fd, "id"));
  if (error) back("/admin", error.message, true);
  back("/admin", "Report marked as resolved.");
}

/* ---------------- Batches ---------------- */

export async function addBatch(fd: FormData) {
  await requireAdmin();
  const name = str(fd, "name").toUpperCase().replace(/\s+/g, "");
  if (!/^Y\d{2}$/.test(name)) back("/admin/batches", "Use the format Y25.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("batches").insert({ name, sort_order: 2000 + Number(name.slice(1)), active: true });
  if (error) back("/admin/batches", error.code === "23505" ? `${name} already exists.` : error.message, true);
  back("/admin/batches", `Added ${name}.`);
}

export async function toggleBatch(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("batches").update({ active: str(fd, "active") === "true" }).eq("name", str(fd, "name"));
  if (error) back("/admin/batches", error.message, true);
  back("/admin/batches", "Updated.");
}

export async function deleteBatch(fd: FormData) {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("batches").delete().eq("name", str(fd, "name"));
  if (error) back("/admin/batches", error.message, true);
  back("/admin/batches", "Batch removed from the list (old posts keep their batch).");
}

/* ---------------- Settings ---------------- */

export async function saveSettings(fd: FormData) {
  const me = await requireAdmin();
  const requireApproval = fd.get("require_approval") === "on";
  const domains = str(fd, "domains")
    .split(/[\s,]+/)
    .map((d) => d.toLowerCase().replace(/^@/, ""))
    .filter((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d));
  if (domains.length === 0) back("/admin/settings", "Keep at least one allowed domain.", true);
  if (!domains.includes(me.email.split("@")[1])) back("/admin/settings", "Your own email's domain must stay in the list, or you would lock yourself out.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("settings").upsert([
    { key: "require_approval", value: requireApproval },
    { key: "allowed_domains", value: domains },
  ]);
  if (error) back("/admin/settings", error.message, true);
  back("/admin/settings", "Settings saved.");
}
