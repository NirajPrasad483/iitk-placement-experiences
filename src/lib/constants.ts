// All dropdown lists in one place. Edit here to change what the form shows.

export const BRANCHES = [
  { value: "AE", label: "AE - Aerospace Engineering" },
  { value: "BSBE", label: "BSBE - Biological Sciences & Bioengineering" },
  { value: "CHE", label: "CHE - Chemical Engineering" },
  { value: "CHM", label: "CHM - Chemistry" },
  { value: "CE", label: "CE - Civil Engineering" },
  { value: "CGS", label: "CGS - Cognitive Science" },
  { value: "CSE", label: "CSE - Computer Science & Engineering" },
  { value: "ES", label: "ES - Earth Sciences" },
  { value: "ECO", label: "ECO - Economics" },
  { value: "EE", label: "EE - Electrical Engineering" },
  { value: "MSE", label: "MSE - Materials Science & Engineering" },
  { value: "MTH", label: "MTH - Mathematics & Statistics" },
  { value: "ME", label: "ME - Mechanical Engineering" },
  { value: "PHY", label: "PHY - Physics" },
  { value: "SDS", label: "SDS - Statistics & Data Science" },
  { value: "IME", label: "IME / DoMS - Management" },
  { value: "Other", label: "Other" },
];

export const DEGREES = ["B.Tech", "B.S.", "Dual Degree", "M.Tech", "M.Sc", "MBA", "M.Des", "PhD", "Other"];

export const PREP_ROLES = [
  { role: "SDE / Software", hint: "e.g. DSA, OS, CN, DBMS, OOPs, system design" },
  { role: "Data Analyst / Data Science", hint: "e.g. SQL, statistics, Python, case studies" },
  { role: "ML / AI", hint: "e.g. ML basics, deep learning, projects, maths" },
  { role: "Quant", hint: "e.g. probability, puzzles, brainteasers, C++" },
  { role: "Core (EE / ME / Civil etc.)", hint: "e.g. core subjects, projects, internships" },
  { role: "Consulting / Product", hint: "e.g. guesstimates, case interviews, product sense" },
  { role: "Other", hint: "anything else" },
];

export const CTC_RANGES = [
  "Prefer not to say",
  "Below 10 LPA",
  "10 - 20 LPA",
  "20 - 40 LPA",
  "40 - 80 LPA",
  "80+ LPA",
];

export const STIPEND_RANGES = [
  "Prefer not to say",
  "Below 50k / month",
  "50k - 1L / month",
  "1L - 2L / month",
  "2L+ / month",
];

// Post types. Each person can write one of each.
export const KINDS = [
  { value: "placement", label: "Placement" },
  { value: "internship", label: "Internship" },
] as const;

export function kindOf(v: string | null | undefined): "placement" | "internship" {
  return v === "internship" ? "internship" : "placement";
}

// v1: interview rounds only. Later add { value: "oa", label: "Online test (OA)" } here
// AND in the database check (supabase/schema.sql -> interview_rounds.round_type).
export const ROUND_TYPES = [
  { value: "technical", label: "Technical interview" },
  { value: "hr", label: "HR interview" },
  { value: "managerial", label: "Managerial interview" },
  { value: "gd", label: "Group discussion" },
  { value: "other", label: "Other" },
] as const;

export const RESULTS = [
  { value: "selected", label: "Selected" },
  { value: "rejected", label: "Not selected" },
  { value: "withdrew", label: "Withdrew / did not continue" },
  { value: "unknown", label: "Not sure" },
] as const;

export const REPORT_REASONS = [
  "Shares confidential / NDA test questions",
  "Wrong or fake information",
  "Offensive content",
  "Other",
];

export function roundLabel(v: string | null | undefined) {
  return ROUND_TYPES.find((r) => r.value === v)?.label ?? "Round";
}
export function resultLabel(v: string | null | undefined) {
  return RESULTS.find((r) => r.value === v)?.label ?? "Not sure";
}
