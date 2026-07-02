"use client";

import { createContext, useContext, useState } from "react";
import type { ScoreResponse, CategorizeResult } from "./types";

/**
 * Holds the most recent scoring run for the session so the Risk Overview,
 * the Claims workspace, and Categorization stay in sync — upload once, reuse
 * everywhere. In-memory (resets on full reload).
 */
interface ScoreState {
  result: ScoreResponse | null;
  setResult: (r: ScoreResponse | null) => void;
  /** The file behind the current scan, so other tabs can reuse it. */
  file: File | null;
  setFile: (f: File | null) => void;
  /** Cached categorization for the current file (so tabs don't re-run it). */
  categorized: CategorizeResult | null;
  setCategorized: (c: CategorizeResult | null) => void;
  query: string;
  setQuery: (q: string) => void;
}

const Ctx = createContext<ScoreState | null>(null);

export function ScoreProvider({ children }: { children: React.ReactNode }) {
  const [result, setResult] = useState<ScoreResponse | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [categorized, setCategorized] = useState<CategorizeResult | null>(null);
  const [query, setQuery] = useState("");
  return (
    <Ctx.Provider
      value={{ result, setResult, file, setFile, categorized, setCategorized, query, setQuery }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useScoreStore() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useScoreStore must be used within ScoreProvider");
  return ctx;
}
