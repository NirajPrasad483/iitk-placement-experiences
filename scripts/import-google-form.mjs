#!/usr/bin/env node
/**
 * Import old Google Form responses into the website database.
 * ------------------------------------------------------------
 * 1. Open the "Placement Responses" Google Sheet -> File -> Download -> CSV.
 * 2. Put SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL in .env.local
 * 3. Try it first without writing anything:
 *        node scripts/import-google-form.mjs responses.csv --dry-run
 * 4. Then really import:
 *        node scripts/import-google-form.mjs responses.csv
 *    Add --add-members to also add every responder's email to the members list.
 *
 * Safe to run twice: a response is skipped if the same email + company was
 * already imported.
 */
import fs from "node:fs";
import { parse } from "csv-parse/sync";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });
dotenv.config({ quiet: true });

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const DRY = args.includes("--dry-run");
const ADD_MEMBERS = args.includes("--add-members");

if (!file) {
  console.error("Usage: node scripts/import-google-form.mjs <responses.csv> [--dry-run] [--add-members]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!DRY && (!url || !key)) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const db = DRY ? null : createClient(url, key, { auth: { persistSession: false } });

// ---------- read CSV ----------
const rows = parse(fs.readFileSync(file), { columns: true, skip_empty_lines: true, bom: true, relax_column_count: true });
console.log(`Read ${rows.length} responses from ${file}`);

// Column titles can have small differences; match by lower-case, trimmed text.
function get(row, ...titles) {
  const keys = Object.keys(row);
  for (const t of titles) {
    const want = t.toLowerCase().trim();
    const k = keys.find((x) => x.toLowerCase().trim() === want);
    if (k && String(row[k]).trim()) return String(row[k]).trim();
  }
  return "";
}

const BRANCH_CODES = ["AE", "BSBE", "CHE", "CHM", "CE", "CGS", "CSE", "ES", "ECO", "EE", "MSE", "MTH", "ME", "PHY", "SDS", "IME"];
function normBranch(b) {
  const up = b.toUpperCase().replace(/[^A-Z]/g, "");
  if (BRANCH_CODES.includes(up)) return up;
  if (up === "CS") return "CSE";
  if (up === "BBE" || up === "BIO") return "BSBE";
  if (up === "CHEM") return "CHE";
  if (up === "MECH") return "ME";
  if (up === "CIVIL") return "CE";
  if (up === "MME" || up === "MSME") return "MSE";
  if (up === "AERO") return "AE";
  if (up === "ECON") return "ECO";
  if (up === "MATH" || up === "MATHS") return "MTH";
  return b; // keep what they typed
}
function normBatch(b) {
  const m = b.match(/(\d{2})\s*$/);
  return m ? `Y${m[1]}` : b;
}
const PREP_ROLES = [
  "SDE / Software",
  "Data Analyst / Data Science",
  "ML / AI",
  "Quant",
  "Core (EE / ME / Civil etc.)",
  "Consulting / Product",
  "Other",
];

// ---------- companies cache ----------
const companyCache = new Map(); // lower(name) -> id
async function loadCompanies() {
  if (DRY) return;
  let from = 0;
  for (;;) {
    const { data, error } = await db.from("companies").select("id,name").range(from, from + 999);
    if (error) throw error;
    data.forEach((c) => companyCache.set(c.name.toLowerCase(), c.id));
    if (data.length < 1000) break;
    from += 1000;
  }
}
async function companyId(name) {
  const clean = name.replace(/\s+/g, " ").trim();
  if (!clean) return null;
  const k = clean.toLowerCase();
  if (companyCache.has(k)) return companyCache.get(k);
  if (DRY) {
    companyCache.set(k, `new:${clean}`);
    return companyCache.get(k);
  }
  const { data, error } = await db.from("companies").insert({ name: clean, status: "approved" }).select("id").single();
  if (error) throw error;
  companyCache.set(k, data.id);
  return data.id;
}

// ---------- main ----------
await loadCompanies();
let imported = 0;
let skipped = 0;
const emails = new Set();

for (const [i, row] of rows.entries()) {
  const email = get(row, "Email Address", "Email", "Email address").toLowerCase();
  const name = get(row, "Your name", "Name");
  const finalCompany = get(row, "Company you got placed in");
  const label = `#${i + 2} ${name || email || "(no name)"} -> ${finalCompany || "(no company)"}`;

  if (!name && !finalCompany) {
    console.log(`skip ${label}: empty row`);
    skipped++;
    continue;
  }
  if (email) emails.add(email);

  const finalId = await companyId(finalCompany);
  const type = get(row, "Placement type").toLowerCase();
  const share = get(row, "How can your answers be shared with juniors?").toLowerCase();

  const submission = {
    status: "published",
    source: "google_form",
    branch: normBranch(get(row, "Branch")) || null,
    batch: normBatch(get(row, "Batch / Year", "Batch")) || null,
    anonymous: share.includes("anonym"),
    final_company_id: finalId && !String(finalId).startsWith("new:") ? finalId : null,
    final_role: get(row, "Role") || null,
    job_location: get(row, "Job location") || null,
    ctc_range: get(row, "CTC range (optional)", "CTC range") || null,
    is_ppo: type ? type === "ppo" : null,
    campus: type === "off-campus" ? "off" : type === "on-campus" ? "on" : null,
    ppo_work: get(row, "PPO - What did you work on during your internship?") || null,
    ppo_extra: get(row, "PPO - What did you do that was unique or extra, which helped you get the PPO?") || null,
    ppo_mentor: get(row, "PPO - How was your relationship with your mentor / manager?") || null,
    ppo_culture: get(row, "PPO - Company culture and work-life balance") || null,
    ppo_advice: get(row, "PPO - Advice for juniors going there as interns") || null,
    prep_months: get(row, "How many months did you prepare? (optional)") || null,
    mistakes_to_avoid: get(row, "Biggest mistakes juniors should avoid") || null,
    overall_advice: get(row, "Your overall advice for juniors") || null,
    process_feedback: get(row, "Feedback on the placement process (optional)") || null,
  };
  const ts = get(row, "Timestamp");
  if (ts && !Number.isNaN(Date.parse(ts))) submission.published_at = new Date(ts).toISOString();

  const preps = PREP_ROLES.map((r) => ({
    role: r,
    topics: get(row, `${r} - Topics I studied`),
    resources: get(row, `${r} - Resources I used`),
  })).filter((p) => p.topics || p.resources);

  const exps = [];
  for (let c = 1; c <= 50; c++) {
    const cname = get(row, `Company ${c} - Name`);
    if (!cname) continue;
    const questions = get(row, `Company ${c} - Questions asked / things you remember`);
    const rounds = Number.parseInt(get(row, `Company ${c} - Number of rounds`), 10);
    const diff = Number.parseInt(get(row, `Company ${c} - Difficulty (optional)`), 10);
    exps.push({
      company: cname,
      role: get(row, `Company ${c} - Role`) || null,
      result: finalCompany && cname.toLowerCase().trim() === finalCompany.toLowerCase().trim() ? "selected" : "unknown",
      num_rounds: Number.isFinite(rounds) ? rounds : null,
      impressed: get(row, `Company ${c} - What was special for this company? What could impress them?`) || null,
      tips: get(row, `Company ${c} - Tips and advice for this company`) || null,
      mistakes: get(row, `Company ${c} - Mistakes you made`) || null,
      difficulty: diff >= 1 && diff <= 5 ? diff : null,
      questions,
    });
  }

  if (DRY) {
    console.log(`would import ${label}: ${preps.length} prep roles, ${exps.length} companies`);
    imported++;
    continue;
  }

  // Skip if already imported (same email + same final company)
  if (email) {
    const { data: prev } = await db
      .from("submission_authors")
      .select("submission_id, submissions!inner(source, final_company_id)")
      .eq("email", email)
      .eq("submissions.source", "google_form");
    if ((prev ?? []).some((p) => p.submissions?.final_company_id === submission.final_company_id)) {
      console.log(`skip ${label}: already imported`);
      skipped++;
      continue;
    }
  }

  const { data: sub, error: e1 } = await db.from("submissions").insert(submission).select("id").single();
  if (e1) {
    console.error(`FAILED ${label}: ${e1.message}`);
    continue;
  }
  await db.from("submission_authors").insert({ submission_id: sub.id, name: name || null, email: email || null });
  if (preps.length) {
    await db.from("role_preps").insert(preps.map((p, k) => ({ ...p, submission_id: sub.id, sort_order: k })));
  }
  for (const [k, x] of exps.entries()) {
    const { data: e, error: e2 } = await db
      .from("company_experiences")
      .insert({
        submission_id: sub.id,
        company_id: await companyId(x.company),
        role: x.role,
        result: x.result,
        num_rounds: x.num_rounds,
        impressed: x.impressed,
        tips: x.tips,
        mistakes: x.mistakes,
        difficulty: x.difficulty,
        sort_order: k,
      })
      .select("id")
      .single();
    if (e2) {
      console.error(`  company block ${k + 1} failed: ${e2.message}`);
      continue;
    }
    // The old form had one big "questions" box -> store it as one round
    if (x.questions) {
      await db.from("interview_rounds").insert({ experience_id: e.id, round_type: "other", questions: x.questions, sort_order: 0 });
    }
  }
  console.log(`ok   ${label}: ${preps.length} prep roles, ${exps.length} companies`);
  imported++;
}

if (ADD_MEMBERS && emails.size) {
  if (DRY) console.log(`would add ${emails.size} emails to the members list`);
  else {
    const { error } = await db
      .from("allowed_emails")
      .upsert([...emails].map((email) => ({ email, role: "member", added_by: "google-form-import" })), {
        onConflict: "email",
        ignoreDuplicates: true,
      });
    console.log(error ? `Could not add members: ${error.message}` : `Added responders to the members list (${emails.size} emails).`);
  }
}

console.log(`\nDone. ${DRY ? "Would import" : "Imported"} ${imported}, skipped ${skipped}.`);
