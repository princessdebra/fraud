"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useScoreStore } from "@/lib/scoreStore";
import {
  flaggedRows, topContributors, scoreDistribution, topAlerts, segmentOf, ownerOf,
} from "@/lib/insights";
import { claimId, claimName, score } from "@/lib/claims";
import { PageHeader } from "@/components/PageHeader";
import { Button, Card } from "@/components/ui";
import { BarList } from "@/components/Dropzone";
import { Donut, TrendChart, Legend, Severity, StatusPill } from "@/components/viz";

interface ModelInfo {
  version: string;
  threshold: number;
  feature_count?: number;
  ae_present?: boolean;
}

export default function OverviewPage() {
  const { user } = useAuth();
  const { result } = useScoreStore();
  const model = useQuery({ queryKey: ["model"], queryFn: () => api.get<ModelInfo>("/settings/model") });

  return (
    <>
      <PageHeader
        title="Risk Overview"
        subtitle="Real-time monitoring of claim risk and fraud indicators."
        actions={
          <Link href="/claims">
            <Button size="sm">Score claims</Button>
          </Link>
        }
      />
      {result ? <RiskDashboard result={result} /> : <EmptyState model={model.data} name={user?.name} />}
    </>
  );
}

function RiskDashboard({ result }: { result: NonNullable<ReturnType<typeof useScoreStore>["result"]> }) {
  const flagged = flaggedRows(result);
  const contributors = topContributors(flagged);
  const dist = scoreDistribution(result);
  const alerts = topAlerts(result);
  const threshold = result.summary.threshold;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        {/* Risk Health Score */}
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Risk Health Score</h2>
              <p className="text-xs text-ink-muted">Flagged share of the latest scan</p>
            </div>
            <Link href="/claims" className="text-sm font-medium text-brand-700 hover:underline">
              View details
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Donut
              value={result.summary.review_rate}
              center={result.summary.flagged.toLocaleString()}
              sub="flagged"
            />
            <div className="min-w-[200px] flex-1">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-medium text-ink-soft">Top Contributors</span>
                <span className="text-xs text-ink-muted">
                  {(result.summary.review_rate * 100).toFixed(1)}% review rate
                </span>
              </div>
              <BarList
                items={contributors.map((c) => ({ label: c.label, value: c.value, hint: `${c.pct}%` }))}
                emptyLabel="No drivers reported"
              />
            </div>
          </div>
        </Card>

        {/* Risk Trend / distribution */}
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Risk Score Distribution</h2>
              <p className="text-xs text-ink-muted">Claims by anomaly score</p>
            </div>
            <span className="text-xs text-ink-muted">threshold {threshold.toFixed(2)}</span>
          </div>
          <TrendChart
            labels={dist.labels}
            series={[
              { name: "All claims", color: "#111318", data: dist.all },
              { name: "Flagged", color: "#C4171B", data: dist.flagged },
            ]}
          />
          <div className="mt-2">
            <Legend items={[{ name: "All claims", color: "#111318" }, { name: "Flagged", color: "#C4171B" }]} />
          </div>
        </Card>
      </div>

      {/* Top Alerts & Incidents */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-base font-semibold text-ink">Top Alerts &amp; Incidents</h2>
          <Link href="/claims" className="text-sm font-medium text-brand-700 hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-ink-muted">
                <th scope="col" className="px-5 py-2.5 font-medium">Severity</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Claim</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Segment</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Risk</th>
                <th scope="col" className="px-5 py-2.5 font-medium">Owner</th>
              </tr>
            </thead>
            <tbody>
              {alerts.map(({ row, index }) => (
                <tr key={claimId(row, index)} className="border-b border-line/60 last:border-0">
                  <td className="px-5 py-3"><Severity score={score(row)} threshold={threshold} /></td>
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">{claimName(row)}</p>
                    <p className="text-xs text-ink-muted">{claimId(row, index)}</p>
                  </td>
                  <td className="px-5 py-3 text-ink-soft">{segmentOf(row)}</td>
                  <td className="px-5 py-3">
                    <StatusPill label={score(row) >= Math.max(threshold, 0.9) ? "Investigating" : "Monitoring"} />
                  </td>
                  <td className="px-5 py-3 text-ink-soft">{ownerOf(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function EmptyState({ model, name }: { model?: ModelInfo; name?: string | null }) {
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card className="flex flex-col items-start justify-center p-8 lg:col-span-2">
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
          No scan yet
        </span>
        <h2 className="mt-3 text-xl font-bold text-ink">
          Welcome{name ? `, ${name.split(" ")[0]}` : ""}
        </h2>
        <p className="mt-1 max-w-md text-sm text-ink-soft">
          Upload a claims file to populate your risk health score, top fraud drivers,
          score distribution, and the highest-priority alerts.
        </p>
        <Link href="/claims" className="mt-5">
          <Button>Upload &amp; score claims</Button>
        </Link>
      </Card>
      <Card className="p-6">
        <h3 className="text-base font-semibold text-ink">Active model</h3>
        <dl className="mt-3 space-y-2.5 text-sm">
          {[
            ["Version", model?.version ?? "—"],
            ["Threshold", model ? model.threshold.toFixed(3) : "—"],
            ["Autoencoder", model ? (model.ae_present ? "Active" : "Off") : "—"],
            ["Features", model?.feature_count ?? "—"],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between border-b border-line/60 pb-2 last:border-0">
              <dt className="text-ink-muted">{k}</dt>
              <dd className="font-medium text-ink">{String(v)}</dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}
