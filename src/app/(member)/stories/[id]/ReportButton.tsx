"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { REPORT_REASONS } from "@/lib/constants";
import { ui, cx } from "@/lib/ui";

export default function ReportButton({ submissionId }: { submissionId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function send() {
    setState("sending");
    const supabase = createClient();
    const { error } = await supabase.rpc("report_submission", {
      p_submission: submissionId,
      p_reason: details.trim() ? `${reason}: ${details.trim()}` : reason,
    });
    if (error) {
      setError(error.message);
      setState("error");
    } else setState("done");
  }

  if (state === "done") return <span className="text-emerald-600">Reported. Admins will check it.</span>;
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="text-slate-500 hover:text-red-600">
        Report
      </button>
    );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/30 px-4" onClick={() => setOpen(false)}>
      <div className="w-full max-w-md rounded-xl bg-white p-5 text-sm shadow-lg" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-base font-semibold text-slate-900">Report this post</h3>
        <p className="mt-1 text-slate-500">Only admins see reports.</p>
        <div className="mt-4 space-y-3">
          <select value={reason} onChange={(e) => setReason(e.target.value)} className={ui.input}>
            {REPORT_REASONS.map((r) => <option key={r}>{r}</option>)}
          </select>
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="More details (optional)" className={ui.textarea} />
          {state === "error" && <p className="text-red-600">{error}</p>}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => setOpen(false)} className={cx(ui.btn, ui.secondary)}>Cancel</button>
          <button onClick={send} disabled={state === "sending"} className={cx(ui.btn, ui.danger)}>
            {state === "sending" ? "Sending..." : "Send report"}
          </button>
        </div>
      </div>
    </div>
  );
}
