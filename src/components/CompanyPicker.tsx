"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Company } from "@/lib/types";
import { ui, cx } from "@/lib/ui";

// Searchable company dropdown.
// Type a few letters -> pick a match. If the company is missing,
// "+ Add ..." creates it as "pending" until an admin approves it.
export default function CompanyPicker({
  companies,
  value,
  onChange,
  onAdded,
  placeholder = "Type to search a company...",
}: {
  companies: Company[];
  value: string;
  onChange: (id: string) => void;
  onAdded: (c: Company) => void;
  placeholder?: string;
}) {
  const selected = companies.find((c) => c.id === value);
  const [text, setText] = useState(selected?.name ?? "");
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [highlight, setHighlight] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(selected?.name ?? "");
  }, [selected?.name]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setText(selected?.name ?? "");
      }
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [selected?.name]);

  const query = text.trim().toLowerCase();
  const matches = useMemo(() => {
    if (!query) return companies.slice(0, 8);
    const starts = companies.filter((c) => c.name.toLowerCase().startsWith(query));
    const contains = companies.filter((c) => !c.name.toLowerCase().startsWith(query) && c.name.toLowerCase().includes(query));
    return [...starts, ...contains].slice(0, 8);
  }, [companies, query]);
  const exact = companies.some((c) => c.name.toLowerCase() === query);
  const canAdd = query.length >= 2 && !exact;

  function pick(c: Company) {
    onChange(c.id);
    setText(c.name);
    setOpen(false);
    setError("");
  }

  async function addNew() {
    setAdding(true);
    setError("");
    const supabase = createClient();
    const { data, error } = await supabase.rpc("add_company", { p_name: text });
    setAdding(false);
    if (error || !data) {
      setError(error?.message ?? "Could not add company");
      return;
    }
    const c = data as Company;
    onAdded(c);
    pick(c);
  }

  const optionCount = matches.length + (canAdd ? 1 : 0);

  return (
    <div ref={boxRef} className="relative">
      <input
        value={text}
        placeholder={placeholder}
        className={ui.input}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setHighlight(0);
          if (value) onChange("");
        }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, optionCount - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (highlight < matches.length) pick(matches[highlight]);
            else if (canAdd) addNew();
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {selected?.status === "pending" && (
        <p className={cx(ui.help, "text-amber-700")}>New company - waiting for admin approval (you can still continue).</p>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
      {open && optionCount > 0 && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg">
          {matches.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(c)}
                className={cx("flex w-full items-center justify-between px-3 py-2 text-left", i === highlight ? "bg-indigo-50" : "hover:bg-slate-50")}
              >
                <span>{c.name}</span>
                {c.status === "pending" && <span className="text-xs text-amber-600">pending</span>}
              </button>
            </li>
          ))}
          {canAdd && (
            <li>
              <button
                type="button"
                disabled={adding}
                onMouseDown={(e) => e.preventDefault()}
                onClick={addNew}
                className={cx(
                  "w-full border-t border-slate-100 px-3 py-2 text-left font-medium text-indigo-700",
                  highlight === matches.length ? "bg-indigo-50" : "hover:bg-slate-50"
                )}
              >
                {adding ? "Adding..." : `+ Add "${text.trim()}" as a new company`}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
