"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { formatDateKey, formatDuration } from "@/lib/dates";
import type { PlanSuggestion, ScheduleBlock } from "@/lib/plan";
import type { Chapter, StudyLevel, Subject } from "@/lib/types";
import { QuickPrep } from "./QuickPrep";

interface PlanBoardProps {
  suggestions: PlanSuggestion[];
  schedule: ScheduleBlock[];
  subjects: Subject[];
  chapters: Chapter[];
  targets: { totalMinutes: number; questionsTotal: number };
  today: string;
  level: StudyLevel;
  addedKeys: string[];
  plannedMinutes: number;
  targetExamDate: string | null;
}

const LEVEL_COPY: Record<StudyLevel, { title: string; body: string }> = {
  beginner: {
    title: "Foundation mode",
    body: "Suggestions favour one concept at a time, with fundamentals before volume.",
  },
  intermediate: {
    title: "Practice mode",
    body: "You know the basics, so the plan pushes revision plus question volume.",
  },
  advanced: {
    title: "Exam mode",
    body: "Timed practice, self-tests and revision come first.",
  },
};

const PRIORITY_CLASS: Record<PlanSuggestion["priority"], string> = {
  high: "badge-yellow",
  medium: "badge-blue",
  low: "badge",
};

function dueLabel(dueDate: string, today: string): string {
  if (dueDate === today) return "Today";
  if (dueDate === addOne(today)) return "Tomorrow";
  return formatDateKey(dueDate, "long");
}

function addOne(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d + 1, 12));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-${String(
    next.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function PlanBoard({
  suggestions,
  schedule,
  subjects,
  chapters,
  targets,
  today,
  level,
  addedKeys,
  plannedMinutes,
  targetExamDate,
}: PlanBoardProps) {
  const { busy, error, run, success } = useMutation();
  const [adding, setAdding] = useState<string | null>(null);
  const added = new Set(addedKeys);
  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
  const totalSchedule = schedule.reduce((sum, block) => sum + block.minutes, 0);
  const copy = LEVEL_COPY[level];

  async function accept(keys: string[]) {
    if (keys.length === 0) return;
    setAdding(keys.length === 1 ? keys[0] : "all");
    await run(() => api.post("/api/plan", { dedupeKeys: keys }), {
      successMessage:
        keys.length === 1 ? "Suggestion added to your tasks." : "Plan added to your tasks.",
    });
    setAdding(null);
  }

  const fresh = suggestions.filter((suggestion) => !added.has(suggestion.dedupeKey));
  const grouped = suggestions.reduce<Record<string, PlanSuggestion[]>>((groups, suggestion) => {
    groups[suggestion.dueDate] = groups[suggestion.dueDate] ?? [];
    groups[suggestion.dueDate].push(suggestion);
    return groups;
  }, {});
  const dueDates = Object.keys(grouped).sort();

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Your plan</h1>
          <p className="lead mt-xs">
            Built from your level, subjects, exams and unfinished chapters. Add a suggestion to turn
            it into a task.
          </p>
        </div>
        <div className="row wrap">
          <Button
            variant="secondary"
            onClick={() => {
              if (fresh.length === 0) return;
              void accept(fresh.map((suggestion) => suggestion.dedupeKey));
            }}
            disabled={busy || fresh.length === 0}
          >
            {adding === "all" ? <span className="spinner" /> : <Icon name="plus" size={14} />}
            Add all{success ? <Icon name="check" size={14} /> : null}
          </Button>
          <Link href="/tasks" className="btn btn-secondary">
            <Icon name="tasks" size={14} /> Task list
          </Link>
        </div>
      </div>

      {error ? <div className="alert mt-md">{error}</div> : null}
      {success ? <div className="alert alert-success mt-md">{success}</div> : null}

      <QuickPrep
        subjects={subjects}
        chapters={chapters}
        today={today}
        dailyMinutes={targets.totalMinutes}
        targetExamDate={targetExamDate}
      />

      <div className="grid-3 mt-lg">
        <div className="card">
          <span className="eyebrow">Study level</span>
          <h2 className="card-title mt-xs">{copy.title}</h2>
          <p className="small muted mt-xs">{copy.body}</p>
          <Link href="/settings" className="btn btn-secondary btn-sm mt-sm">
            Change level
          </Link>
        </div>
        <div className="card">
          <span className="eyebrow">Daily minimums</span>
          <div className="row mt-xs" style={{ alignItems: "baseline", gap: 5 }}>
            <span className="stat-value" style={{ fontSize: 32 }}>
              {formatDuration(targets.totalMinutes)}
            </span>
            <span className="small muted">study</span>
          </div>
          <p className="small muted mt-xs">
            {targets.questionsTotal} practice questions · subjects add up to{" "}
            {formatDuration(
              subjects.reduce((sum, subject) => sum + (subject.targetMinutes ?? 0), 0),
            )}
          </p>
          <Link href="/settings" className="btn btn-secondary btn-sm mt-sm">
            Edit targets
          </Link>
        </div>
        <div className="card">
          <span className="eyebrow">Today&apos;s plan</span>
          <div className="row mt-xs" style={{ alignItems: "baseline", gap: 5 }}>
            <span className="stat-value" style={{ fontSize: 32 }}>
              {formatDuration(plannedMinutes)}
            </span>
            <span className="small muted">suggested</span>
          </div>
          <p className="small muted mt-xs">
            {plannedMinutes < targets.totalMinutes
              ? `${formatDuration(targets.totalMinutes - plannedMinutes)} still unplanned — add your own block or use today's sessions.`
              : "The suggestions cover your daily study target."}
          </p>
        </div>
      </div>

      <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)" }}>
        <div className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Suggested next moves</h2>
              <p className="card-sub">
                {suggestions.length} suggestion{suggestions.length === 1 ? "" : "s"} · accepting one
                adds it to your task list.
              </p>
            </div>
          </div>

          {suggestions.length === 0 ? (
            <div className="empty">
              <strong>No suggestions right now.</strong>
              <span className="small">
                Add a subject, chapter or exam and the generator will have something to work with.
              </span>
              <div className="row mt-sm" style={{ justifyContent: "center" }}>
                <Link href="/subjects" className="btn btn-secondary btn-sm">
                  Subjects
                </Link>
                <Link href="/exams" className="btn btn-secondary btn-sm">
                  Exams
                </Link>
              </div>
            </div>
          ) : (
            <div className="stack" style={{ gap: 18 }}>
              {dueDates.map((dueDate) => (
                <div key={dueDate}>
                  <div className="between" style={{ marginBottom: 7 }}>
                    <h3 className="eyebrow">{dueLabel(dueDate, today)}</h3>
                    <span className="tiny muted">
                      {grouped[dueDate].length} item{grouped[dueDate].length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="stack" style={{ gap: 8 }}>
                    {grouped[dueDate].map((suggestion) => {
                      const subject = suggestion.subjectId
                        ? subjectById.get(suggestion.subjectId)
                        : null;
                      const isAdded = added.has(suggestion.dedupeKey);
                      return (
                        <div
                          key={suggestion.dedupeKey}
                          className="card card-tight"
                          style={{
                            background: "var(--surface-soft)",
                            padding: 14,
                            opacity: isAdded ? 0.6 : 1,
                          }}
                        >
                          <div className="between wrap" style={{ gap: 12 }}>
                            <div className="grow" style={{ minWidth: 200 }}>
                              <div className="row wrap" style={{ gap: 7 }}>
                                <span
                                  className={`badge ${PRIORITY_CLASS[suggestion.priority]}`}
                                  style={{ fontSize: 10, textTransform: "uppercase" }}
                                >
                                  {suggestion.priority}
                                </span>
                                {subject ? (
                                  <span className="row tiny muted" style={{ gap: 5 }}>
                                    <span
                                      className="dot"
                                      style={{ background: subject.color, width: 6, height: 6 }}
                                    />
                                    {subject.name}
                                  </span>
                                ) : null}
                                <span className="chip" style={{ padding: "1px 7px", fontSize: 10 }}>
                                  {suggestion.kind}
                                </span>
                              </div>
                              <div style={{ fontSize: 14, fontWeight: 500, marginTop: 5 }}>
                                {suggestion.title}
                              </div>
                              <p className="tiny muted mt-xs">{suggestion.reason}</p>
                              <p className="tiny" style={{ color: "var(--muted-soft)", marginTop: 3 }}>
                                {formatDuration(suggestion.estimatedMinutes)} estimated ·{" "}
                                {formatDateKey(suggestion.dueDate)}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busy || isAdded}
                              onClick={() => void accept([suggestion.dedupeKey])}
                            >
                              {adding === suggestion.dedupeKey ? (
                                <span className="spinner" />
                              ) : isAdded ? (
                                <Icon name="check" size={13} />
                              ) : (
                                <Icon name="plus" size={13} />
                              )}
                              {isAdded ? "Added" : "Accept"}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Daily time split</h2>
                <p className="card-sub">Derived from your own per-subject targets.</p>
              </div>
              <Icon name="clock" size={16} style={{ color: "var(--muted)" }} />
            </div>
            {schedule.length === 0 ? (
              <p className="small muted">No daily targets set.</p>
            ) : (
              <>
                <div
                  className="row"
                  style={{ gap: 3, height: 14, borderRadius: 999, overflow: "hidden" }}
                  aria-hidden="true"
                >
                  {schedule.map((block, index) => {
                    const subject = block.subjectId
                      ? subjectById.get(block.subjectId)
                      : null;
                    return (
                      <div
                        key={`${block.label}-${index}`}
                        style={{
                          width: `${totalSchedule > 0 ? (block.minutes / totalSchedule) * 100 : 0}%`,
                          background: subject?.color ?? "var(--primary)",
                          opacity: 0.85,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="stack mt-md" style={{ gap: 9 }}>
                  {schedule.map((block, index) => {
                    const subject = block.subjectId
                      ? subjectById.get(block.subjectId)
                      : null;
                    return (
                      <div key={`${block.label}-${index}`} className="between tiny">
                        <span className="row" style={{ gap: 6 }}>
                          <span
                            className="dot"
                            style={{ background: subject?.color ?? "var(--primary)", width: 7, height: 7 }}
                          />
                          {block.label}
                        </span>
                        <span className="muted">{formatDuration(block.minutes)}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="divider" />
                <div className="between small">
                  <span className="muted">Planned study</span>
                  <strong>{formatDuration(totalSchedule)}</strong>
                </div>
                {totalSchedule !== targets.totalMinutes ? (
                  <p className="tiny muted mt-xs">
                    {totalSchedule < targets.totalMinutes
                      ? `Subject targets cover ${formatDuration(totalSchedule)} of your ${formatDuration(
                          targets.totalMinutes,
                        )} goal — add a general study block.`
                      : `Subject targets exceed your ${formatDuration(
                          targets.totalMinutes,
                        )} goal by ${formatDuration(totalSchedule - targets.totalMinutes)}.`}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className="card">
            <h2 className="card-title">How this plan is built</h2>
            <ul className="small muted mt-sm" style={{ paddingLeft: 18, display: "grid", gap: 7 }}>
              <li>Exams within 14 days get a practice paper first.</li>
              <li>Each subject contributes its next unfinished chapter.</li>
              <li>Subjects with a question target get a daily question block.</li>
              <li>Chapters completed in the last week get a spaced self-test.</li>
              <li>Accepting a suggestion writes a task with a stable dedupe key.</li>
            </ul>
            <div className="divider" />
            <p className="tiny muted">
              Nothing here is invented progress. Suggestions only point at chapters and exams you
              actually entered.
            </p>
          </div>

          <div className="card card-soft">
            <div className="between">
              <span className="small body-strong">Already added</span>
              <span className="badge">{addedKeys.length}</span>
            </div>
            <p className="tiny muted mt-xs">
              Pending tasks matching a suggestion are shown as added and cannot be duplicated.
            </p>
            <Link href="/tasks" className="btn btn-secondary btn-sm mt-sm btn-block">
              Review tasks
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
