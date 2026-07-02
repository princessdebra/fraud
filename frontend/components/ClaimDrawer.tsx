"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ClaimRow } from "@/lib/types";
import {
  claimId,
  claimKey,
  claimName,
  score,
  detailEntries,
  EXPLANATION_COL,
} from "@/lib/claims";
import { Drawer } from "./Drawer";
import { Button, Card, Input, RiskBadge } from "./ui";

interface Note {
  text?: string;
  note_text?: string;
  created_by?: string;
  created_at?: string;
}

export function ClaimDrawer({
  row,
  index,
  threshold,
  open,
  onClose,
}: {
  row: ClaimRow | null;
  index: number;
  threshold: number;
  open: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const id = row ? claimKey(row, index) : ""; // unique key for notes/feedback API
  const displayId = row ? claimId(row, index) : "";
  const [note, setNote] = useState("");

  const notes = useQuery({
    queryKey: ["notes", id],
    queryFn: () => api.get<{ notes: Note[] }>(`/claims/${encodeURIComponent(id)}/notes`),
    enabled: open && !!id,
  });

  const addNote = useMutation({
    mutationFn: () => api.post(`/claims/${encodeURIComponent(id)}/notes`, { text: note }),
    onSuccess: () => {
      setNote("");
      qc.invalidateQueries({ queryKey: ["notes", id] });
    },
  });

  const feedback = useMutation({
    mutationFn: (verdict: string) =>
      api.post(`/claims/${encodeURIComponent(id)}/feedback`, {
        verdict,
        comments: "",
        // Capture the model's decision at review time for precision/recall.
        model_flagged: row ? Boolean(row.needs_review) : null,
        model_score: row ? score(row) : null,
      }),
  });

  if (!row) return null;
  const explanation = String(row[EXPLANATION_COL] ?? "").trim();
  const reasons = explanation ? explanation.split(/[;•\n]+/).map((s) => s.trim()).filter(Boolean) : [];

  return (
    <Drawer open={open} onClose={onClose} title={`Claim ${displayId}`} width="max-w-md">
      <div className="space-y-6">
        {/* Risk summary */}
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-ink-muted">Claimant</p>
              <p className="text-lg font-semibold text-ink">{claimName(row)}</p>
            </div>
            <RiskBadge score={score(row)} threshold={threshold} />
          </div>
        </Card>

        {/* Why flagged */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-ink">Why this was flagged</h3>
          {reasons.length ? (
            <ul className="space-y-2">
              {reasons.map((r, i) => (
                <li
                  key={i}
                  className="flex gap-2 rounded-xl bg-white px-3 py-2 text-sm text-ink-soft ring-1 ring-line"
                >
                  <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />
                  {r}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-muted">No specific drivers reported by the model.</p>
          )}
        </section>

        {/* Reviewer verdict */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-ink">Reviewer verdict</h3>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => feedback.mutate("fraud")}
              loading={feedback.isPending && feedback.variables === "fraud"}
            >
              Confirm fraud
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => feedback.mutate("legitimate")}
              loading={feedback.isPending && feedback.variables === "legitimate"}
            >
              Mark legitimate
            </Button>
          </div>
          {feedback.isSuccess && (
            <p className="mt-2 text-xs text-risk-low">Verdict recorded.</p>
          )}
        </section>

        {/* Notes */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-ink">Notes</h3>
          <div className="space-y-2">
            {notes.data?.notes?.length ? (
              notes.data.notes.map((n, i) => (
                <div key={i} className="rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line">
                  <p className="text-ink-soft">{n.text ?? n.note_text}</p>
                  <p className="mt-1 text-xs text-ink-muted">
                    {n.created_by} {n.created_at ? `· ${n.created_at}` : ""}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-ink-muted">No notes yet.</p>
            )}
          </div>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (note.trim()) addNote.mutate();
            }}
          >
            <label htmlFor="note" className="sr-only">
              Add a note
            </label>
            <Input
              id="note"
              placeholder="Add a note…"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button type="submit" size="sm" loading={addNote.isPending}>
              Add
            </Button>
          </form>
        </section>

        {/* Raw fields */}
        <section>
          <h3 className="mb-2 text-sm font-semibold text-ink">Claim details</h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl bg-white p-4 text-sm ring-1 ring-line">
            {detailEntries(row).map(([k, v]) => (
              <div key={k} className="min-w-0">
                <dt className="truncate text-xs text-ink-muted">{k}</dt>
                <dd className="truncate font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </Drawer>
  );
}
