import type { ClaimRow } from "./types";

/** Canonical column names produced by the scorer (lowercase_snake_case). */
export const SCORE_COL = "combined_anomaly_score";
export const REVIEW_COL = "needs_review";
export const EXPLANATION_COL = "explanation";

const ID_CANDIDATES = ["visit_id", "claim_id", "claim", "id"];

export function pickValue(row: ClaimRow, candidates: string[]): string | null {
  for (const c of candidates) {
    if (row[c] != null && row[c] !== "") return String(row[c]);
  }
  return null;
}

/** Raw visit identifier. In this dataset it's a concatenation of
 *  "<CLAIMANT NAME><visit number><PROVIDER>", e.g. "JUDY WAIRIMU45536.22AVENUE". */
function visitRaw(row: ClaimRow): string | null {
  return pickValue(row, ID_CANDIDATES);
}

/** Stable, unique key for React lists and per-claim API calls (notes/feedback). */
export function claimKey(row: ClaimRow, index: number): string {
  return visitRaw(row) ?? `row-${index}`;
}

/** Human-friendly claim id for display — the numeric visit token if present. */
export function claimId(row: ClaimRow, index: number): string {
  const v = visitRaw(row);
  if (v) {
    const num = v.match(/\d[\d.]*/);
    return num ? num[0] : v;
  }
  return `row-${index}`;
}

/** Claimant name: prefer a real name column, else the leading text of visit_id. */
export function claimName(row: ClaimRow): string {
  const direct = pickValue(row, ["claimant_name", "claimant", "member_name", "name"]);
  if (direct && Number.isNaN(Number(direct))) return direct;
  const v = visitRaw(row);
  if (v) {
    const lead = v.match(/^[^\d]+/);
    const name = lead?.[0]?.trim();
    if (name) return name;
  }
  return "—";
}

export function provider(row: ClaimRow): string {
  return pickValue(row, ["provider"]) ?? "—";
}
export function company(row: ClaimRow): string {
  return pickValue(row, ["company"]) ?? "—";
}

export function score(row: ClaimRow): number {
  const v = row[SCORE_COL];
  return typeof v === "number" ? v : Number(v ?? 0);
}

/** Columns worth surfacing in the detail drawer, excluding internal noise. */
export function detailEntries(row: ClaimRow): [string, string][] {
  const skip = new Set([EXPLANATION_COL, REVIEW_COL]);
  return Object.entries(row)
    .filter(([k, v]) => !skip.has(k) && v != null && v !== "")
    .map(([k, v]) => [prettyKey(k), formatVal(v)]);
}

export function prettyKey(k: string): string {
  return k.replace(/_/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());
}

function formatVal(v: unknown): string {
  if (typeof v === "number") {
    return Number.isInteger(v) ? String(v) : v.toFixed(4).replace(/\.?0+$/, "");
  }
  return String(v);
}
