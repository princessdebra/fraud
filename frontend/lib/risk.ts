/** Map a 0..1 anomaly score to a semantic risk tier + presentation tokens. */
export type RiskTier = "low" | "medium" | "high" | "critical";

export function riskTier(score: number, threshold = 0.85): RiskTier {
  if (score >= Math.max(threshold, 0.9)) return "critical";
  if (score >= threshold) return "high";
  if (score >= threshold * 0.75) return "medium";
  return "low";
}

export const riskLabel: Record<RiskTier, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

/** Tailwind classes per tier — color is paired with text so it's not the only cue. */
export const riskClasses: Record<RiskTier, string> = {
  low: "bg-risk-low/10 text-risk-low ring-risk-low/20",
  medium: "bg-risk-medium/10 text-risk-medium ring-risk-medium/25",
  high: "bg-risk-high/10 text-risk-high ring-risk-high/25",
  critical: "bg-risk-critical/10 text-risk-critical ring-risk-critical/25",
};
