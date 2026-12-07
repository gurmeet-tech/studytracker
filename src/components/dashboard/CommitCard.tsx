"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SlideCommit from "@/components/reactbits/SlideCommit";
import { api, errorMessage } from "@/lib/client";
import { formatDuration } from "@/lib/dates";
import type { DailyCommit } from "@/lib/types";

interface CommitCardProps {
  todayKey: string;
  commit: DailyCommit | null;
  preview: {
    minutes: number;
    questions: number;
    tasksCompleted: number;
    chaptersCompleted: number;
  };
}

function committedTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

export function CommitCard({ todayKey, commit, preview }: CommitCardProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const snapshot = commit ?? null;

  async function lockIn() {
    setError(null);
    setNotice(null);
    try {
      await api.post("/api/commits", { dateKey: todayKey });
      setNotice("Today's snapshot saved.");
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
      throw caught;
    }
  }

  return (
    <div className="card card-yellow" style={{ padding: 20 }}>
      <div className="between">
        <div>
          <p className="eyebrow" style={{ color: "rgba(10,10,10,0.6)" }}>
            Daily close-out
          </p>
          <h2 className="card-title" style={{ marginTop: 2 }}>
            {snapshot ? "Today is locked in" : "Lock in today's effort"}
          </h2>
        </div>
        <span
          className="badge"
          style={{
            background: "rgba(10,10,10,0.1)",
            color: "#0a0a0a",
            borderColor: "rgba(10,10,10,0.2)",
          }}
        >
          {snapshot ? `Saved ${committedTime(snapshot.committedAt)}` : "Snapshot"}
        </span>
      </div>

      <div className="row wrap mt-md" style={{ gap: 18 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.5px" }}>
            {formatDuration(snapshot?.minutes ?? preview.minutes)}
          </div>
          <div className="tiny" style={{ color: "rgba(10,10,10,0.6)" }}>
            studied
          </div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{snapshot?.questions ?? preview.questions}</div>
          <div className="tiny" style={{ color: "rgba(10,10,10,0.6)" }}>
            questions
          </div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>
            {snapshot?.tasksCompleted ?? preview.tasksCompleted}
          </div>
          <div className="tiny" style={{ color: "rgba(10,10,10,0.6)" }}>
            tasks done
          </div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>
            {snapshot?.chaptersCompleted ?? preview.chaptersCompleted}
          </div>
          <div className="tiny" style={{ color: "rgba(10,10,10,0.6)" }}>
            chapters completed
          </div>
        </div>
      </div>

      {snapshot ? (
        <p className="small mt-md" style={{ color: "rgba(10,10,10,0.68)" }}>
          This snapshot stays fixed. New sessions and completions are still saved separately.
        </p>
      ) : (
        <div className="mt-md">
          <SlideCommit
            label="Slide to save today"
            doneLabel="Snapshot saved"
            errorLabel="Could not save, try again"
            onConfirm={lockIn}
          />
          <p className="tiny mt-xs" style={{ color: "rgba(10,10,10,0.58)" }}>
            Records today&apos;s hours, questions and completed work.
          </p>
        </div>
      )}

      {error ? (
        <p className="small mt-sm" style={{ color: "#7f1d1d" }}>
          {error}
        </p>
      ) : null}
      {notice && !error ? (
        <p className="small mt-sm" style={{ color: "#14532d" }}>
          {notice}
        </p>
      ) : null}
    </div>
  );
}
