"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
import type { ClaimRow, ScoreResponse } from "@/lib/types";
import { claimId, claimKey, claimName, provider, company, score } from "@/lib/claims";
import { riskTier, type RiskTier } from "@/lib/risk";
import { useScoreStore } from "@/lib/scoreStore";
import { PageHeader } from "@/components/PageHeader";
import { Button, Card, RiskBadge, Spinner, Stat } from "@/components/ui";
import { Dropzone } from "@/components/Dropzone";
import { ClaimDrawer } from "@/components/ClaimDrawer";

const PAGE_SIZE = 25;
type RiskFilter = "all" | "critical" | "high" | "medium";

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values.filter((v) => v && v !== "—"))].sort((a, b) => a.localeCompare(b));
}

export default function ClaimsPage() {
  const { result, setResult, setFile, setCategorized, query } = useScoreStore();
  const [selected, setSelected] = useState<{ row: ClaimRow; index: number } | null>(null);
  const [page, setPage] = useState(0);
  const [providerF, setProviderF] = useState("");
  const [companyF, setCompanyF] = useState("");
  const [riskF, setRiskF] = useState<RiskFilter>("all");
  const inputRef = useRef<HTMLInputElement>(null);

  const scoreMut = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return api.upload<ScoreResponse>("/score", fd);
    },
    onMutate: (file: File) => {
      setFile(file);
      setCategorized(null);
    },
    onSuccess: setResult,
  });

  const threshold = result?.summary.threshold ?? 0.85;
  const q = query.trim().toLowerCase();

  const providers = useMemo(() => (result ? uniqueSorted(result.rows.map(provider)) : []), [result]);
  const companies = useMemo(() => (result ? uniqueSorted(result.rows.map(company)) : []), [result]);

  const filtered = useMemo(() => {
    if (!result) return [];
    let rows = result.rows.map((row, index) => ({ row, index }));
    if (riskF !== "all") rows = rows.filter((r) => riskTier(score(r.row), threshold) === (riskF as RiskTier));
    if (providerF) rows = rows.filter((r) => provider(r.row) === providerF);
    if (companyF) rows = rows.filter((r) => company(r.row) === companyF);
    if (q) {
      rows = rows.filter(({ row, index }) =>
        `${claimId(row, index)} ${claimName(row)} ${provider(row)} ${company(row)} ${row.explanation ?? ""}`
          .toLowerCase()
          .includes(q)
      );
    }
    return rows;
  }, [result, riskF, providerF, companyF, q, threshold]);

  // Reset to the first page whenever the filters change.
  useEffect(() => setPage(0), [q, providerF, companyF, riskF]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const clampedPage = Math.min(page, totalPages - 1);
  const start = clampedPage * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  const anyFilter = !!(q || providerF || companyF || riskF !== "all");

  return (
    <>
      <PageHeader
        title="Claims"
        subtitle="Upload a claims file to score, then filter and review flagged cases."
        actions={
          result && (
            <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()}>
              Upload new file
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
          if (f) scoreMut.mutate(f);
        }}
      />

      {!result && (
        <Dropzone
          onFile={(f) => scoreMut.mutate(f)}
          loading={scoreMut.isPending}
          busyLabel="Scoring your claims…"
          title="Drop a CSV or Excel file to score"
          subtitle="Claim, claimant, visit, and provider fields."
          error={scoreMut.error instanceof ApiError ? scoreMut.error.message : null}
        />
      )}

      {scoreMut.isPending && result && (
        <p className="mb-4 flex items-center gap-2 text-sm text-ink-muted">
          <Spinner className="h-4 w-4" /> Scoring…
        </p>
      )}

      {result && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Stat label="Claims scored" value={result.summary.total.toLocaleString()} />
            <Stat label="Flagged for review" value={result.summary.flagged.toLocaleString()} tone="brand" />
            <Stat label="Review rate" value={`${(result.summary.review_rate * 100).toFixed(1)}%`} />
            <Stat label="Model" value={result.summary.model_version} sub={`threshold ${threshold.toFixed(3)}`} />
          </div>

          {/* Filter bar */}
          <Card className="flex flex-wrap items-end gap-3 p-4">
            <Filter label="Provider" value={providerF} onChange={setProviderF} options={providers} allLabel="All providers" />
            <Filter label="Company" value={companyF} onChange={setCompanyF} options={companies} allLabel="All companies" />
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-ink-muted">Risk</label>
              <select
                value={riskF}
                onChange={(e) => setRiskF(e.target.value as RiskFilter)}
                className="h-9 rounded-lg bg-white px-2 text-sm capitalize ring-1 ring-line focus:ring-2 focus:ring-brand-600"
              >
                <option value="all">All levels</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
              </select>
            </div>
            {anyFilter && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setProviderF("");
                  setCompanyF("");
                  setRiskF("all");
                }}
              >
                Clear filters
              </Button>
            )}
            <p className="ml-auto self-center text-sm text-ink-muted">
              {filtered.length.toLocaleString()} claim{filtered.length === 1 ? "" : "s"}
              {anyFilter && " matched"}
            </p>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <caption className="sr-only">Flagged claims, riskiest first</caption>
                <thead>
                  <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                    <th scope="col" className="px-4 py-2 font-medium">Claimant</th>
                    <th scope="col" className="px-4 py-2 font-medium">Provider</th>
                    <th scope="col" className="px-4 py-2 font-medium">Company</th>
                    <th scope="col" className="px-4 py-2 font-medium">Risk</th>
                    <th scope="col" className="px-4 py-2 font-medium">Top driver</th>
                    <th scope="col" className="px-4 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map(({ row, index }) => (
                    <tr key={claimKey(row, index)} className="border-b border-line/60 last:border-0 hover:bg-surface-muted/60">
                      <td className="px-4 py-2 align-middle">
                        <div className="flex items-baseline gap-2">
                          <span className="max-w-[170px] truncate font-medium text-ink" title={claimName(row)}>
                            {claimName(row)}
                          </span>
                          <span className="shrink-0 text-xs text-ink-muted">{claimId(row, index)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2 text-ink-soft">
                        <div className="max-w-[160px] truncate" title={provider(row)}>{provider(row)}</div>
                      </td>
                      <td className="px-4 py-2 text-ink-soft">
                        <div className="max-w-[150px] truncate" title={company(row)}>{company(row)}</div>
                      </td>
                      <td className="px-4 py-2"><RiskBadge score={score(row)} threshold={threshold} /></td>
                      <td className="px-4 py-2 text-ink-muted">
                        <div className="max-w-[240px] truncate" title={String(row.explanation ?? "")}>
                          {String(row.explanation ?? "—")}
                        </div>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <Button variant="ghost" size="sm" onClick={() => setSelected({ row, index })}>
                          Review
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-ink-muted">
                        No claims match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {filtered.length > PAGE_SIZE && (
              <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm">
                <p className="text-ink-muted">
                  Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of {filtered.length.toLocaleString()}
                </p>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" disabled={clampedPage === 0} onClick={() => setPage(clampedPage - 1)}>
                    Previous
                  </Button>
                  <span className="text-ink-soft">
                    Page {clampedPage + 1} of {totalPages}
                  </span>
                  <Button variant="secondary" size="sm" disabled={clampedPage >= totalPages - 1} onClick={() => setPage(clampedPage + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      <ClaimDrawer
        row={selected?.row ?? null}
        index={selected?.index ?? 0}
        threshold={threshold}
        open={!!selected}
        onClose={() => setSelected(null)}
      />
    </>
  );
}

function Filter({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allLabel: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label className="text-xs font-medium text-ink-muted">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 max-w-[220px] rounded-lg bg-white px-2 text-sm ring-1 ring-line focus:ring-2 focus:ring-brand-600"
      >
        <option value="">{allLabel}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
