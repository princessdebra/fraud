import type { ClaimRow, ScoreResponse } from "./types";
import { score, pickValue } from "./claims";

/** Flagged claims (needs_review), already riskiest-first from the API. */
export function flaggedRows(result: ScoreResponse): ClaimRow[] {
  return result.rows.filter((r) => r.needs_review);
}

/**
 * Aggregate the model's plain-language drivers across flagged claims into the
 * top contributing patterns, with each pattern's share of flagged claims.
 */
export function topContributors(rows: ClaimRow[], limit = 5) {
  const counts = new Map<string, number>();
  for (const r of rows) {
    const raw = String(r.explanation ?? "").trim();
    if (!raw) continue;
    const seen = new Set<string>();
    for (const part of raw.split(/[;•\n]+/)) {
      // Normalise "High frequency of claims (6 claims)" → "High frequency of claims"
      const label = part.replace(/\([^)]*\)/g, "").replace(/\d+/g, "").replace(/\s+/g, " ").trim();
      if (!label || seen.has(label)) continue;
      seen.add(label);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  const total = rows.length || 1;
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([label, n]) => ({ label, value: n, pct: Math.round((n / total) * 100) }));
}

/**
 * Distribution of anomaly scores into bins, for the trend chart. Returns two
 * series (all claims vs flagged) plus x-axis labels.
 */
export function scoreDistribution(result: ScoreResponse, bins = 12) {
  const all = new Array(bins).fill(0);
  const flagged = new Array(bins).fill(0);
  for (const r of result.rows) {
    const s = Math.min(Math.max(score(r), 0), 0.999999);
    const b = Math.floor(s * bins);
    all[b] += 1;
    if (r.needs_review) flagged[b] += 1;
  }
  const labels = Array.from({ length: bins }, (_, i) =>
    i % 3 === 0 ? (i / bins).toFixed(2) : ""
  );
  return { all, flagged, labels };
}

const SEGMENT_KEYS = ["broad_benefit", "benefit", "provider", "company"];
const OWNER_KEYS = ["assignee", "reviewer", "owner"];

export function segmentOf(row: ClaimRow): string {
  return pickValue(row, SEGMENT_KEYS) ?? "—";
}
export function ownerOf(row: ClaimRow): string {
  return pickValue(row, OWNER_KEYS) ?? "Unassigned";
}

/** Highest-risk flagged claims for the alerts/incidents table. */
export function topAlerts(result: ScoreResponse, n = 6) {
  return flaggedRows(result)
    .slice(0, n)
    .map((row, index) => ({ row, index }));
}
