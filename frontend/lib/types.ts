export interface User {
  id: number;
  email: string;
  name?: string | null;
  role: "admin" | "analyst" | string;
}

export interface ScoreSummary {
  total: number;
  flagged: number;
  review_rate: number;
  threshold: number;
  model_version: string;
}

export type ClaimRow = Record<string, string | number | boolean | null>;

export interface ScoreResponse {
  summary: ScoreSummary;
  columns: string[];
  rows: ClaimRow[];
}

export interface CategorizeResult {
  summary: {
    flagged: number;
    by_category: { category: string; count: number }[];
    by_priority: { priority: string; count: number }[];
  };
  providers: ClaimRow[];
  rows: ClaimRow[];
}
