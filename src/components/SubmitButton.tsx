"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending ? "Saving..." : children}
    </button>
  );
}
