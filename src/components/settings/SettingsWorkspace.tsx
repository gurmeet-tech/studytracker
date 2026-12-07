"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { formatDuration } from "@/lib/dates";
import type { Profile, StudyLevel, Subject } from "@/lib/types";

interface SettingsWorkspaceProps {
  profile: Profile;
  subjects: Subject[];
  counts: {
    chapters: number;
    tasks: number;
    sessions: number;
    exams: number;
    notes: number;
    quizQuestions: number;
    commits: number;
  };
}

const LEVELS: Array<{ value: StudyLevel; title: string; description: string }> = [
  {
    value: "beginner",
    title: "Starting fresh",
    description: "Prioritise fundamentals. Suggestions avoid assuming prior coverage.",
  },
  {
    value: "intermediate",
    title: "Around halfway",
    description: "Balance revision with practice and close specific gaps.",
  },
  {
    value: "advanced",
    title: "Revision mode",
    description: "Timed tests, self-tests and revision come first.",
  },
];

export function SettingsWorkspace({ profile, subjects, counts }: SettingsWorkspaceProps) {
  const { busy, error, success, run } = useMutation();
  const [name, setName] = useState(profile.name);
  const [school, setSchool] = useState(profile.school);
  const [level, setLevel] = useState<StudyLevel>(profile.level);
  const [examDate, setExamDate] = useState(profile.targetExamDate ?? "");
  const [hours, setHours] = useState(profile.dailyTargets.totalMinutes / 60);
  const [questions, setQuestions] = useState(profile.dailyTargets.questionsTotal);

  const subjectMinutes = subjects.reduce((sum, subject) => sum + (subject.targetMinutes ?? 0), 0);
  const totalMinutes = Math.round(hours * 60);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    await run(
      () =>
        api.patch("/api/profile", {
          name: name.trim(),
          school: school.trim(),
          level,
          targetExamDate: examDate || null,
          dailyTargets: {
            totalMinutes: Math.max(0, Math.min(24 * 60, Math.round(hours * 60))),
            questionsTotal: Math.max(0, Math.min(5000, Math.round(questions))),
          },
        }),
      { successMessage: "Settings saved." },
    );
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Profile &amp; targets</h1>
          <p className="lead mt-xs">
            These values drive the dashboard, plan generator, streaks and every target calculation.
          </p>
        </div>
        <Link href="/subjects" className="btn btn-secondary">
          <Icon name="book" size={14} /> Manage subjects
        </Link>
      </div>

      <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)" }}>
        <form onSubmit={save} className="card">
          <div className="card-head">
            <div>
              <h2 className="card-title">Your details</h2>
              <p className="card-sub">Saved server-side in the local study database.</p>
            </div>
            <Icon name="settings" size={17} style={{ color: "var(--muted)" }} />
          </div>

          <div className="form-grid">
            <label className="field">
              <span className="label">Name</span>
              <input
                className="input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={60}
                required
              />
            </label>
            <label className="field">
              <span className="label">School / coaching (optional)</span>
              <input
                className="input"
                value={school}
                onChange={(event) => setSchool(event.target.value)}
                maxLength={120}
                placeholder="e.g. Delhi Public School"
              />
            </label>
            <label className="field">
              <span className="label">Target exam date</span>
              <input
                className="input"
                type="date"
                value={examDate}
                onChange={(event) => setExamDate(event.target.value)}
              />
              <span className="hint">Leave blank to hide the dashboard countdown fallback.</span>
            </label>
            <label className="field">
              <span className="label">Focused study per day (hours)</span>
              <input
                className="input"
                type="number"
                min={0}
                max={24}
                step={0.25}
                value={hours}
                onChange={(event) => setHours(Number(event.target.value) || 0)}
              />
            </label>
            <label className="field">
              <span className="label">Practice questions per day</span>
              <input
                className="input"
                type="number"
                min={0}
                max={5000}
                value={questions}
                onChange={(event) => setQuestions(Number(event.target.value) || 0)}
              />
            </label>
          </div>

          <div className="field mt-lg">
            <span className="label">Study level</span>
            <div className="grid-3 mt-xs">
              {LEVELS.map((option) => {
                const selected = level === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setLevel(option.value)}
                    className="card card-tight"
                    style={{
                      textAlign: "left",
                      cursor: "pointer",
                      borderColor: selected ? "rgba(31, 85, 241, 0.52)" : "var(--hairline)",
                      background: selected ? "rgba(31, 85, 241, 0.06)" : "var(--surface-soft)",
                    }}
                    aria-pressed={selected}
                  >
                    <div className="between">
                      <strong style={{ fontSize: 13 }}>{option.title}</strong>
                      <span
                        className="dot"
                        style={{
                          background: selected ? "var(--accent-blue)" : "transparent",
                          boxShadow: selected ? "none" : "inset 0 0 0 1.5px var(--hairline-strong)",
                        }}
                      />
                    </div>
                    <span className="tiny muted" style={{ display: "block", marginTop: 5 }}>
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {error ? <div className="alert mt-md">{error}</div> : null}
          {success ? <div className="alert alert-success mt-md">{success}</div> : null}

          <div className="between wrap mt-md">
            <span className="tiny muted">
              Changes recalculate every derived number immediately — no fake carry-over.
            </span>
            <Button type="submit" disabled={busy}>
              {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
              Save settings
            </Button>
          </div>
        </form>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card">
            <h2 className="card-title">Target consistency</h2>
            <div className="stack mt-sm" style={{ gap: 8 }}>
              <div className="between small">
                <span className="muted">Total daily study</span>
                <strong>{formatDuration(totalMinutes)}</strong>
              </div>
              <div className="between small">
                <span className="muted">Subject targets add up to</span>
                <strong>{formatDuration(subjectMinutes)}</strong>
              </div>
              <div className="between small">
                <span className="muted">Questions per day</span>
                <strong>{questions}</strong>
              </div>
            </div>
            {subjectMinutes > 0 && subjectMinutes !== totalMinutes ? (
              <p className="tiny mt-sm" style={{ color: subjectMinutes > totalMinutes ? "var(--amber)" : "var(--muted)" }}>
                {subjectMinutes > totalMinutes
                  ? `Subject targets exceed the daily goal by ${formatDuration(
                      subjectMinutes - totalMinutes,
                    )}. The plan scales subject blocks down, but you may want to align them.`
                  : `${formatDuration(
                      totalMinutes - subjectMinutes,
                    )} of the daily goal is not assigned to a subject. Add a general study block or raise subject targets.`}
              </p>
            ) : (
              <p className="tiny muted mt-sm">Subject targets align with the daily study goal.</p>
            )}
            <Link href="/subjects" className="btn btn-secondary btn-sm mt-sm btn-block">
              Edit subject targets
            </Link>
          </div>

          <div className="card">
            <h2 className="card-title">Stored data</h2>
            <p className="card-sub">Everything below is really in the database.</p>
            <div className="grid-2 mt-sm" style={{ gap: 9 }}>
              {[
                ["Subjects", subjects.length],
                ["Chapters", counts.chapters],
                ["Tasks", counts.tasks],
                ["Sessions", counts.sessions],
                ["Exams", counts.exams],
                ["Notes", counts.notes],
                ["Quiz questions", counts.quizQuestions],
                ["Daily close-outs", counts.commits],
              ].map(([label, value]) => (
                <div key={String(label)} className="between tiny">
                  <span className="muted">{label}</span>
                  <span>{value}</span>
                </div>
              ))}
            </div>
            <div className="divider" />
            <p className="tiny muted">
              Data is stored as validated JSON on the server and survives refreshes, restarts and
              rebuilds. Back up the <span className="mono">data/db.json</span> file to preserve it.
            </p>
          </div>

          <div className="card card-soft">
            <h2 className="card-title">Privacy</h2>
            <p className="small muted mt-xs">
              No accounts, no telemetry, no cloud sync. This tracker runs against its own local
              database file on this machine.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
