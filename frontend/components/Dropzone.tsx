"use client";

import { useRef, useState } from "react";
import { Button, Card, Spinner } from "./ui";

/** Reusable drag-and-drop file input for CSV/XLSX uploads. */
export function Dropzone({
  onFile,
  loading,
  error,
  title = "Drop a CSV or Excel file",
  subtitle = "Claim, claimant, visit, and provider fields.",
  busyLabel = "Working…",
}: {
  onFile: (file: File) => void;
  loading?: boolean;
  error?: string | null;
  title?: string;
  subtitle?: string;
  busyLabel?: string;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function handle(files: FileList | null) {
    const f = files?.[0];
    if (f) onFile(f);
  }

  return (
    <Card
      className={`grid place-items-center border-2 border-dashed p-12 text-center transition-colors ${
        drag ? "border-brand-600 bg-brand-50" : "border-line"
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        handle(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        className="sr-only"
        onChange={(e) => handle(e.target.files)}
      />
      {loading ? (
        <div className="flex items-center gap-3 text-ink-soft">
          <Spinner className="h-5 w-5 text-brand-600" /> {busyLabel}
        </div>
      ) : (
        <div className="max-w-sm">
          <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <path d="M12 16V4m0 0L8 8m4-4l4 4" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" />
            </svg>
          </div>
          <p className="font-semibold text-ink">{title}</p>
          <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>
          <Button className="mt-4" onClick={() => inputRef.current?.click()}>
            Browse files
          </Button>
          {error && (
            <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

/** Horizontal bar list for distributions (category counts, verdicts, etc.). */
export function BarList({
  items,
  emptyLabel = "No data",
}: {
  items: { label: string; value: number; hint?: string }[];
  emptyLabel?: string;
}) {
  if (!items.length) return <p className="text-sm text-ink-muted">{emptyLabel}</p>;
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="truncate text-ink-soft">{it.label}</span>
            <span className="tabular-nums font-medium text-ink">{it.hint ?? it.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-sunken">
            <div
              className="h-full rounded-full bg-brand-600"
              style={{ width: `${(it.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
