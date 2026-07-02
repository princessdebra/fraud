"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { Card, Spinner, Stat } from "@/components/ui";
import { BarList } from "@/components/Dropzone";

interface Classification {
  labeled: number;
  confusion: { tp: number; fp: number; fn: number; tn: number };
  precision: number | null;
  recall: number | null;
  f1: number | null;
}

interface Metrics {
  total_reviewed: number;
  confirmed_fraud?: number;
  confirmed_rate?: number;
  verdicts: { verdict: string; count: number }[];
  reviewers: { reviewer: string; count: number }[];
  timeline: { date: string; count: number }[];
  classification?: Classification | null;
}

const pct = (v: number | null) => (v == null ? "—" : `${(v * 100).toFixed(1)}%`);

export default function EvaluationPage() {
  const q = useQuery({
    queryKey: ["evaluation"],
    queryFn: () => api.get<Metrics>("/evaluation/metrics"),
  });

  return (
    <>
      <PageHeader
        title="Evaluation"
        subtitle="Model performance measured against analyst verdicts."
      />

      {q.isLoading ? (
        <div className="grid place-items-center p-10">
          <Spinner className="h-5 w-5 text-brand-600" />
        </div>
      ) : q.isError ? (
        <Card className="p-6 text-sm text-brand-700">Could not load evaluation metrics.</Card>
      ) : q.data && q.data.total_reviewed === 0 ? (
        <Card className="p-8 text-center">
          <p className="font-semibold text-ink">No reviewer feedback yet</p>
          <p className="mt-1 text-sm text-ink-muted">
            Confirm or clear claims in the Claims workspace to populate these metrics.
          </p>
        </Card>
      ) : q.data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <Stat label="Claims reviewed" value={q.data.total_reviewed} />
            <Stat label="Confirmed fraud" value={q.data.confirmed_fraud ?? 0} tone="brand" />
            <Stat
              label="Confirmed-fraud rate"
              value={`${((q.data.confirmed_rate ?? 0) * 100).toFixed(1)}%`}
              sub="Share of reviews confirmed as fraud"
            />
          </div>

          {q.data.classification ? (
            <ClassificationPanel c={q.data.classification} />
          ) : (
            <Card className="p-5">
              <h2 className="text-base font-semibold text-ink">Precision & recall</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Available once claims are reviewed with the model&apos;s decision captured.
                New verdicts record this automatically — earlier feedback predates the change.
              </p>
            </Card>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-ink">Verdict distribution</h2>
              <BarList
                items={q.data.verdicts.map((v) => ({ label: v.verdict, value: v.count }))}
              />
            </Card>
            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-ink">Most active reviewers</h2>
              <BarList
                items={q.data.reviewers.map((r) => ({ label: r.reviewer, value: r.count }))}
                emptyLabel="No reviewer data"
              />
            </Card>
          </div>

          {q.data.timeline.length > 0 && (
            <Card className="p-5">
              <h2 className="mb-4 text-base font-semibold text-ink">Reviews over time</h2>
              <BarList
                items={q.data.timeline.map((t) => ({ label: t.date, value: t.count }))}
              />
            </Card>
          )}
        </div>
      ) : null}
    </>
  );
}

function ClassificationPanel({ c }: { c: Classification }) {
  const cells: { key: keyof Classification["confusion"]; label: string; tone: string }[] = [
    { key: "tp", label: "True positives", tone: "bg-risk-low/10 text-risk-low" },
    { key: "fp", label: "False positives", tone: "bg-risk-high/10 text-risk-high" },
    { key: "fn", label: "False negatives", tone: "bg-risk-critical/10 text-risk-critical" },
    { key: "tn", label: "True negatives", tone: "bg-surface-sunken text-ink-soft" },
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="grid grid-cols-3 gap-4 lg:col-span-2 lg:grid-cols-3">
        <Stat label="Precision" value={pct(c.precision)} sub="Of flagged, share truly fraud" />
        <Stat label="Recall" value={pct(c.recall)} sub="Of fraud, share the model caught" />
        <Stat label="F1 score" value={pct(c.f1)} tone="brand" />
      </div>
      <Card className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Confusion matrix</h2>
          <span className="text-xs text-ink-muted">{c.labeled} labeled</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {cells.map((cell) => (
            <div key={cell.key} className={`rounded-xl p-3 ${cell.tone}`}>
              <p className="text-2xl font-bold tabular-nums">{c.confusion[cell.key]}</p>
              <p className="text-xs font-medium">{cell.label}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
