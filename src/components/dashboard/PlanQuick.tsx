"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/client";
import { formatDuration } from "@/lib/dates";
import { useMutation } from "@/components/ui/useMutation";
import { Button } from "@/components/ui/Button";
import type { PlanSuggestion } from "@/lib/plan";

interface PlanQuickProps {
  suggestions: PlanSuggestion[];
}

const PRIORITY_CLASS: Record<PlanSuggestion["priority"], string> = {
  high: "badge-yellow",
  medium: "badge-blue",
  low: "badge",
};

export function PlanQuick({ suggestions }: PlanQuickProps) {
  const { busy, error, run } = useMutation();
  const [addingKey, setAddingKey] = useState<string | null>(null);

  async function add(keys: string[]) {
    setAddingKey(keys.length === 1 ? keys[0] : "all");
    await run(() => api.post("/api/plan", { dedupeKeys: keys }));
    setAddingKey(null);
  }

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2 className="card-title">Suggested next moves</h2>
          <p className="card-sub">Generated from your level, targets, exams and unfinished chapters.</p>
        </div>
        <Link href="/plan" className="btn btn-secondary btn-sm" prefetch={false}>
          Full plan
        </Link>
      </div>

      {error ? <div className="alert" style={{ marginBottom: 12 }}>{error}</div> : null}

      {suggestions.length === 0 ? (
        <div className="empty">
          <strong>Your plan is clear.</strong>
          <span className="small">Add a subject or chapter to get new suggestions.</span>
        </div>
      ) : (
        <div className="stack" style={{ gap: 8 }}>
          {suggestions.map((suggestion) => (
            <div
              key={suggestion.dedupeKey}
              className="card card-tight"
              style={{ background: "var(--surface-soft)", padding: 13 }}
            >
              <div className="between wrap" style={{ gap: 10 }}>
                <div className="grow">
                  <div className="row wrap" style={{ gap: 7 }}>
                    <span className={`badge ${PRIORITY_CLASS[suggestion.priority]}`} style={{ fontSize: 11 }}>
                      {suggestion.priority}
                    </span>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{suggestion.title}</span>
                  </div>
                  <p className="tiny muted mt-xs">{suggestion.reason}</p>
                  <p className="tiny" style={{ color: "var(--muted-soft)", marginTop: 3 }}>
                    {formatDuration(suggestion.estimatedMinutes)} · due {suggestion.dueDate}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void add([suggestion.dedupeKey])}
                >
                  {addingKey === suggestion.dedupeKey ? <span className="spinner" /> : null}
                  Add
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {suggestions.length > 1 ? (
        <Button
          className="mt-sm"
          variant="primary"
          block
          disabled={busy}
          onClick={() => void add(suggestions.map((item) => item.dedupeKey))}
        >
          {addingKey === "all" ? <span className="spinner" /> : null}
          Add all suggestions to tasks
        </Button>
      ) : null}
    </div>
  );
}
