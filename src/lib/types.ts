// Shapes of the data the form sends to the database (save_submission).

export type RoundInput = {
  round_type: string;
  questions: string;
  difficulty: string;
};

export type ExperienceInput = {
  key: string; // only for React lists, not saved
  company_id: string;
  role: string;
  result: string;
  impressed: string;
  tips: string;
  mistakes: string;
  difficulty: string;
  rounds: RoundInput[];
};

export type PrepInput = { role: string; topics: string; resources: string };

export type Kind = "placement" | "internship";

export type SubmissionInput = {
  kind: Kind;
  display_name: string;
  anonymous: boolean;
  branch: string;
  degree: string;
  batch: string;
  final_company_id: string;
  final_role: string;
  job_location: string;
  ctc_range: string;
  is_ppo: boolean | null;
  campus: "" | "on" | "off";
  ppo_work: string;
  ppo_extra: string;
  ppo_mentor: string;
  ppo_culture: string;
  ppo_advice: string;
  prep_months: string;
  role_preps: PrepInput[];
  experiences: ExperienceInput[];
  mistakes_to_avoid: string;
  overall_advice: string;
  process_feedback: string;
};

export type Company = { id: string; name: string; status: "approved" | "pending" };

export type FeedRow = {
  id: string;
  kind: string;
  submission_id: string;
  company_id: string | null;
  company_name: string | null;
  role: string | null;
  result: string;
  difficulty: number | null;
  num_rounds: number | null;
  impressed: string | null;
  tips: string | null;
  mistakes: string | null;
  branch: string | null;
  batch: string | null;
  degree: string | null;
  is_ppo: boolean | null;
  campus: string | null;
  anonymous: boolean;
  published_at: string | null;
  author_name: string | null;
  round_count: number;
};

export type RoundRow = {
  id: string;
  experience_id: string;
  round_type: string;
  questions: string | null;
  difficulty: number | null;
  sort_order: number;
};
