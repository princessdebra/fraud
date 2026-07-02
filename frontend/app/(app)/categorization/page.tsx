"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { ClaimRow, CategorizeResult, ScoreResponse } from "@/lib/types";
import { prettyKey } from "@/lib/claims";
import { useScoreStore } from "@/lib/scoreStore";
import { PageHeader } from "@/components/PageHeader";
import { Card, Badge, Button, Stat, Spinner } from "@/components/ui";
import { Dropzone, BarList } from "@/components/Dropzone";

const priorityTone: Record<string, string> = {
  "Immediate Review": "bg-risk-critical/10 text-risk-critical ring-risk-critical/20",
  "High Priority": "bg-risk-high/10 text-risk-high ring-risk-high/20",
  "Standard Review": "bg-risk-medium/10 text-risk-medium ring-risk-medium/20",
  "Low Priority": "bg-surface-sunken text-ink-muted ring-line",
};

export default function CategorizationPage() {
  const { result, categorized, setCategorized } = useScoreStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const autoRan = useRef<ScoreResponse | null>(null);

  // Instant path: categorize the rows already scored in Claims (no re-scoring).
  const rowsMut = useMutation({
    mutationFn: (rows: ClaimRow[]) => api.post<CategorizeResult>("/categorize/rows", { rows }),
    onSuccess: setCategorized,
  });
  // Fallback path: a different file, scored + categorized server-side.
  const fileMut = useMutation({
    mutationFn: (f: File) => {
      const fd = new FormData();
      fd.append("file", f);
      return api.upload<CategorizeResult>("/categorize", fd);
    },
    onSuccess: setCategorized,
  });

  useEffect(() => {
    if (result && !categorized && autoRan.current !== result && !rowsMut.isPending) {
      autoRan.current = result;
      rowsMut.mutate(result.rows);
    }
  }, [result, categorized, rowsMut]);

  function runFile(f: File) {
    autoRan.current = result; // block the rows effect from also firing
    setCategorized(null);
    fileMut.mutate(f);
  }

  const busy = rowsMut.isPending || fileMut.isPending;
  const data = categorized;
  const err = (rowsMut.error ?? fileMut.error) instanceof ApiError
    ? (rowsMut.error ?? fileMut.error as ApiError).message
    : null;

  return (
    <>
      <PageHeader
        title="Categorization"
        subtitle="Group flagged claims by fraud pattern and review priority."
        actions={
          (result || data) && (
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              Use a different file
            </Button>
          )
        }
      />

      <input
        ref={inputRef}
        type="file"
        accept=".csv,.xlsx"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) runFile(f);
        }}
      />

      {busy ? (
        <Card className="grid place-items-center p-12 text-center">
          <div className="flex items-center gap-3 text-ink-soft">
            <Spinner className="h-5 w-5 text-brand-600" />
            {fileMut.isPending ? "Scoring and categorizing…" : "Categorizing your scored claims…"}
          </div>
        </Card>
      ) : data ? (
        <Results data={data} />
      ) : result ? (
        <Card className="grid place-items-center p-12 text-ink-muted">Preparing…</Card>
      ) : (
        <Dropzone
          onFile={runFile}
          busyLabel="Scoring and categorizing…"
          title="Drop a claims file to categorize"
          subtitle="Or score a file in the Claims tab and it'll appear here automatically."
          error={err}
        />
      )}
    </>
  );
}

function Results({ data }: { data: CategorizeResult }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Flagged claims" value={data.summary.flagged} tone="brand" />
        <Stat label="Categories" value={data.summary.by_category.length} />
        <Stat
          label="Immediate review"
          value={data.summary.by_priority.find((p) => p.priority === "Immediate Review")?.count ?? 0}
        />
        <Stat label="Providers implicated" value={data.providers.length} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">By fraud pattern</h2>
          <BarList items={data.summary.by_category.map((c) => ({ label: c.category, value: c.count }))} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-4 text-base font-semibold text-ink">By review priority</h2>
          <BarList items={data.summary.by_priority.map((p) => ({ label: p.priority, value: p.count }))} />
        </Card>
      </div>

      {data.providers.length > 0 && (
        <Card className="overflow-hidden">
          <h2 className="border-b border-line px-5 py-3 text-base font-semibold text-ink">
            Providers with flagged claims
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                  {Object.keys(data.providers[0]).map((k) => (
                    <th key={k} scope="col" className="px-5 py-2.5 font-medium">{prettyKey(k)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.providers.map((p, i) => (
                  <tr key={i} className="border-b border-line/60 last:border-0">
                    {Object.values(p).map((v, j) => (
                      <td key={j} className="px-5 py-3 text-ink-soft">
                        {typeof v === "number" ? v.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(v ?? "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <h2 className="border-b border-line px-5 py-3 text-base font-semibold text-ink">Categorized claims</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                <th scope="col" className="px-5 py-2.5 font-medium">Pattern</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Priority</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Drivers</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.slice(0, 100).map((r: ClaimRow, i: number) => (
                <tr key={i} className="border-b border-line/60 last:border-0 align-top">
                  <td className="px-5 py-3 font-medium text-ink">{String(r.primary_category ?? "—")}</td>
                  <td className="px-5 py-3">
                    <Badge className={priorityTone[String(r.review_priority)] ?? "bg-surface-sunken text-ink-muted ring-line"}>
                      {String(r.review_priority ?? "—")}
                    </Badge>
                  </td>
                  <td className="max-w-md px-5 py-3 text-ink-muted">{String(r.category_reasons ?? "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
