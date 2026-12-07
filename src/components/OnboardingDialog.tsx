"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { errorMessage } from "@/lib/client";
import { formatDateKey, formatDuration } from "@/lib/dates";
import { STARTER_SUBJECTS } from "@/lib/seed";
import type { StudyLevel } from "@/lib/types";

interface SubjectChoice {
  name: string;
  color: string;
  include: boolean;
  targetMinutes: number;
  targetQuestions: number;
  loadStarterChapters: boolean;
}

const LEVELS: Array<{ value: StudyLevel; title: string; description: string }> = [
  {
    value: "beginner",
    title: "Starting from the beginning",
    description: "Most of the syllabus is still new. I want to build fundamentals first.",
  },
  {
    value: "intermediate",
    title: "Partway through",
    description: "I know several chapters and need to close gaps with regular practice.",
  },
  {
    value: "advanced",
    title: "Revision stage",
    description: "Most chapters are covered. I need tests, revision and exam speed.",
  },
];

const STEP_LABELS = [
  "Your name",
  "Your level",
  "Exam date",
  "Daily targets",
  "Subjects",
  "Review",
];

const CORE_SUBJECTS = ["Mathematics", "Physics", "Chemistry"];
const DEFAULT_HOURS = 6;
const DEFAULT_QUESTIONS = 45;

function makeSubjectChoices(): SubjectChoice[] {
  return STARTER_SUBJECTS.map((subject) => ({
    name: subject.name,
    color: subject.color,
    include: CORE_SUBJECTS.includes(subject.name),
    targetMinutes: subject.targetMinutes,
    targetQuestions: subject.targetQuestions,
    loadStarterChapters: true,
  }));
}

export function OnboardingDialog({ initialName = "" }: { initialName?: string }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [level, setLevel] = useState<StudyLevel>("intermediate");
  const [examDate, setExamDate] = useState("");
  const [hours, setHours] = useState(DEFAULT_HOURS);
  const [questions, setQuestions] = useState(DEFAULT_QUESTIONS);
  const [subjects, setSubjects] = useState<SubjectChoice[]>(makeSubjectChoices);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = subjects.filter((subject) => subject.include);
  const fallbackSubjects = makeSubjectChoices().filter((subject) => subject.include);
  const reviewSubjects = chosen.length > 0 ? chosen : fallbackSubjects;
  const reviewName = name.trim() || "Student";
  const reviewHours =
    Number.isFinite(hours) && hours > 0 ? Math.min(14, Math.max(0.5, hours)) : DEFAULT_HOURS;
  const reviewQuestions =
    Number.isFinite(questions) && questions > 0
      ? Math.min(500, Math.floor(questions))
      : DEFAULT_QUESTIONS;
  const chosenMinutes = chosen.reduce((sum, subject) => sum + subject.targetMinutes, 0);
  const progress = ((step + 1) / STEP_LABELS.length) * 100;

  function updateSubject(index: number, patch: Partial<SubjectChoice>) {
    setSubjects((current) =>
      current.map((subject, position) => (position === index ? { ...subject, ...patch } : subject)),
    );
  }

  function next() {
    setError(null);
    if (step < STEP_LABELS.length - 1) {
      setStep((current) => current + 1);
      return;
    }
    void finish(false);
  }

  function back() {
    setError(null);
    setStep((current) => Math.max(0, current - 1));
  }

  async function finish(useDefaults: boolean) {
    setBusy(true);
    setError(null);

    const finalName = useDefaults ? "Student" : reviewName;
    const finalLevel = useDefaults ? "intermediate" : level;
    const finalExamDate = useDefaults ? "" : examDate;
    const finalHours = useDefaults ? DEFAULT_HOURS : reviewHours;
    const finalQuestions = useDefaults ? DEFAULT_QUESTIONS : reviewQuestions;
    const finalSubjects = useDefaults ? fallbackSubjects : reviewSubjects;

    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: finalName,
          level: finalLevel,
          school: "",
          targetExamDate: finalExamDate || null,
          dailyTargets: {
            totalMinutes: Math.round(finalHours * 60),
            questionsTotal: Math.round(finalQuestions),
          },
          subjects: finalSubjects.map((subject) => ({
            name: subject.name,
            color: subject.color,
            targetMinutes: Math.round(subject.targetMinutes),
            targetQuestions: Math.round(subject.targetQuestions),
            loadStarterChapters: subject.loadStarterChapters,
          })),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Could not finish setup.");
      }
      window.location.replace("/");
    } catch (caught) {
      setError(errorMessage(caught));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      wide
      dismissible={false}
      title="Set up your workspace"
      subtitle={`Step ${step + 1} of ${STEP_LABELS.length} · ${STEP_LABELS[step]}`}
      onClose={() => undefined}
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          next();
        }}
      >
        <div className="onboarding-progress" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>

        <div className="onboarding-step">
          {step === 0 ? (
            <div className="stack" style={{ gap: 14 }}>
              <div>
                <h3 className="section-title">Welcome. What should we call you?</h3>
                <p className="small muted mt-xs">
                  This takes about a minute. We will set up your subjects, daily targets and first
                  plan, and you can change everything later.
                </p>
              </div>
              <label className="field">
                <span className="label">Your name</span>
                <input
                  className="input"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Aarav"
                  maxLength={60}
                  autoFocus
                />
                <span className="hint">Optional. Leave it blank and we will use “Student”.</span>
              </label>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="stack" style={{ gap: 14 }}>
              <div>
                <h3 className="section-title">Where are you in the syllabus?</h3>
                <p className="small muted mt-xs">
                  This changes the starting plan and how much revision the tracker suggests.
                </p>
              </div>
              <div className="onboarding-choices">
                {LEVELS.map((option) => {
                  const selected = level === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setLevel(option.value)}
                      className={`onboarding-choice${selected ? " selected" : ""}`}
                      aria-pressed={selected}
                    >
                      <span className="between" style={{ gap: 10 }}>
                        <strong>{option.title}</strong>
                        <span className="choice-radio" aria-hidden="true" />
                      </span>
                      <span className="small muted">{option.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="stack" style={{ gap: 14 }}>
              <div>
                <h3 className="section-title">When is your target exam?</h3>
                <p className="small muted mt-xs">
                  Optional. This powers the countdown on your dashboard. You can add or change it
                  later.
                </p>
              </div>
              <label className="field">
                <span className="label">Target exam date</span>
                <input
                  className="input"
                  type="date"
                  value={examDate}
                  onChange={(event) => setExamDate(event.target.value)}
                />
              </label>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="stack" style={{ gap: 14 }}>
              <div>
                <h3 className="section-title">What should a normal study day look like?</h3>
                <p className="small muted mt-xs">
                  These are your daily minimums. Progress, streaks and the plan use them.
                </p>
              </div>
              <div className="form-grid">
                <label className="field">
                  <span className="label">Focused study per day</span>
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      className="input"
                      type="number"
                      min={0.5}
                      max={14}
                      step={0.5}
                      value={hours}
                      onChange={(event) => setHours(Number(event.target.value) || 0)}
                    />
                    <span className="small muted">hours</span>
                  </div>
                </label>
                <label className="field">
                  <span className="label">Practice questions per day</span>
                  <div className="row" style={{ gap: 8 }}>
                    <input
                      className="input"
                      type="number"
                      min={0}
                      max={500}
                      value={questions}
                      onChange={(event) => setQuestions(Number(event.target.value) || 0)}
                    />
                    <span className="small muted">questions</span>
                  </div>
                </label>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="stack" style={{ gap: 12 }}>
              <div>
                <h3 className="section-title">Which subjects are you taking?</h3>
                <p className="small muted mt-xs">
                  Starter chapters are a standard Class 12 outline. Rename or remove anything later.
                </p>
              </div>
              <div className="onboarding-subjects">
                {subjects.map((subject, index) => (
                  <div
                    key={subject.name}
                    className={`onboarding-subject${subject.include ? " selected" : ""}`}
                  >
                    <label className="check grow" style={{ minWidth: 180 }}>
                      <input
                        type="checkbox"
                        checked={subject.include}
                        onChange={(event) =>
                          updateSubject(index, { include: event.target.checked })
                        }
                      />
                      <span className="dot" style={{ background: subject.color }} />
                      <strong>{subject.name}</strong>
                    </label>

                    {subject.include ? (
                      <div className="onboarding-subject-targets">
                        <label className="field">
                          <span className="tiny muted">Minutes/day</span>
                          <input
                            className="input input-sm"
                            type="number"
                            min={0}
                            max={720}
                            value={subject.targetMinutes}
                            onChange={(event) =>
                              updateSubject(index, {
                                targetMinutes: Number(event.target.value) || 0,
                              })
                            }
                          />
                        </label>
                        <label className="field">
                          <span className="tiny muted">Questions</span>
                          <input
                            className="input input-sm"
                            type="number"
                            min={0}
                            max={500}
                            value={subject.targetQuestions}
                            onChange={(event) =>
                              updateSubject(index, {
                                targetQuestions: Number(event.target.value) || 0,
                              })
                            }
                          />
                        </label>
                        <label className="check" style={{ fontSize: 12 }}>
                          <input
                            type="checkbox"
                            checked={subject.loadStarterChapters}
                            onChange={(event) =>
                              updateSubject(index, {
                                loadStarterChapters: event.target.checked,
                              })
                            }
                          />
                          Starter chapters
                        </label>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
              <p className="tiny muted">
                {chosen.length > 0
                  ? `${chosen.length} subject${chosen.length === 1 ? "" : "s"} selected · ${formatDuration(chosenMinutes)} per day across subjects`
                  : "Nothing selected — Mathematics, Physics and Chemistry will be added by default."}
              </p>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="stack" style={{ gap: 16 }}>
              <div>
                <h3 className="section-title">Review your workspace</h3>
                <p className="small muted mt-xs">
                  Check the basics before we create your dashboard. Everything stays editable.
                </p>
              </div>

              <div className="review-grid">
                <div>
                  <span className="eyebrow">Name</span>
                  <p className="body-strong mt-xs">{reviewName}</p>
                </div>
                <div>
                  <span className="eyebrow">Level</span>
                  <p className="body-strong mt-xs">
                    {LEVELS.find((option) => option.value === level)?.title}
                  </p>
                </div>
                <div>
                  <span className="eyebrow">Target exam</span>
                  <p className="body-strong mt-xs">
                    {examDate ? formatDateKey(examDate, "long") : "Not set"}
                  </p>
                </div>
                <div>
                  <span className="eyebrow">Daily minimum</span>
                  <p className="body-strong mt-xs">
                    {formatDuration(Math.round(reviewHours * 60))} · {reviewQuestions} questions
                  </p>
                </div>
              </div>

              <div>
                <span className="eyebrow">Subjects</span>
                <div className="stack mt-xs" style={{ gap: 8 }}>
                  {reviewSubjects.map((subject) => (
                    <div key={subject.name} className="between small">
                      <span className="row" style={{ gap: 8 }}>
                        <span className="dot" style={{ background: subject.color }} />
                        {subject.name}
                      </span>
                      <span className="muted">
                        {subject.targetMinutes} min · {subject.targetQuestions} questions
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {chosen.length === 0 ? (
                <p className="small muted">
                  No subjects were selected, so the three core subjects will be added. You can
                  change them any time.
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="alert mt-md" role="alert">
            {error}
          </div>
        ) : null}

        <div className="onboarding-actions">
          <Button type="button" variant="secondary" onClick={back} disabled={step === 0 || busy}>
            Back
          </Button>
          <div className="row" style={{ gap: 10 }}>
            <button
              type="button"
              className="onboarding-skip"
              onClick={() => void finish(true)}
              disabled={busy}
            >
              Use defaults
            </button>
            <Button type="submit" disabled={busy}>
              {busy ? <span className="spinner" /> : null}
              {step === STEP_LABELS.length - 1 ? "Create my workspace" : "Continue"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
