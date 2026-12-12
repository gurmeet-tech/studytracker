"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { api, errorMessage } from "@/lib/client";
import { addDays, formatClock, formatDateKey, formatDuration } from "@/lib/dates";
import {
  createTimer,
  elapsedMs,
  pauseTimer,
  resumeTimer,
  stopTimer,
  type StoppedTimer,
} from "@/lib/timer";
import { clearTimerDraft, loadTimerDraft, saveTimerDraft } from "@/lib/timer-storage";
import type { Chapter, StudySession, Subject, TimerDraft } from "@/lib/types";

interface TimerWorkspaceProps {
  subjects: Subject[];
  chapters: Chapter[];
  sessions: StudySession[];
  today: string;
  todayMinutes: number;
  todayQuestions: number;
  targetMinutes: number;
  targetQuestions: number;
  initialSubjectId?: string;
  initialChapterId?: string;
}

export function TimerWorkspace({
  subjects,
  chapters,
  sessions,
  today,
  todayMinutes,
  todayQuestions,
  targetMinutes,
  targetQuestions,
  initialSubjectId,
  initialChapterId,
}: TimerWorkspaceProps) {
  const router = useRouter();
  const initialSubject =
    subjects.find((subject) => subject.id === initialSubjectId)?.id ?? subjects[0]?.id ?? "";
  const initialChapter =
    initialChapterId &&
    chapters.some(
      (chapter) => chapter.id === initialChapterId && chapter.subjectId === initialSubject,
    )
      ? initialChapterId
      : "";
  const [timer, setTimer] = useState<TimerDraft | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [subjectId, setSubjectId] = useState(initialSubject);
  const [chapterId, setChapterId] = useState(initialChapter);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<StoppedTimer | null>(null);
  const [questions, setQuestions] = useState("0");
  const [sessionNotes, setSessionNotes] = useState("");
  const [recovered, setRecovered] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [deleting, setDeleting] = useState<StudySession | null>(null);

  const subjectById = useMemo(
    () => new Map(subjects.map((subject) => [subject.id, subject])),
    [subjects],
  );
  const chapterById = useMemo(
    () => new Map(chapters.map((chapter) => [chapter.id, chapter])),
    [chapters],
  );

  useEffect(() => {
    const draft = loadTimerDraft();
    if (draft) {
      if (!subjects.some((subject) => subject.id === draft.subjectId)) {
        clearTimerDraft();
      } else {
        const validChapter = draft.chapterId && chapters.some((chapter) => chapter.id === draft.chapterId)
          ? draft.chapterId
          : null;
        setTimer({ ...draft, chapterId: validChapter });
        setSubjectId(draft.subjectId);
        setChapterId(validChapter ?? "");
        setRecovered(true);
      }
    }
    setLoaded(true);
    // Subject/chapter lists are stable initial props for this mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!timer || timer.status !== "running") return;
    setNow(Date.now());
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, [timer]);

  const availableChapters = chapters.filter((chapter) => chapter.subjectId === subjectId);
  const elapsed = timer ? elapsedMs(timer, now) : 0;
  const canStart = Boolean(subjectId) && loaded;

  function start() {
    if (!subjectId) {
      setError("Choose a subject before starting.");
      return;
    }
    setError(null);
    setNotice(null);
    const next = createTimer({ subjectId, chapterId: chapterId || null, dateKey: today, now: Date.now() });
    setTimer(next);
    saveTimerDraft(next);
    setRecovered(false);
    setNow(Date.now());
  }

  function pause() {
    if (!timer) return;
    const next = pauseTimer(timer, Date.now());
    setTimer(next);
    saveTimerDraft(next);
    setNow(Date.now());
  }

  function resume() {
    if (!timer) return;
    const next = resumeTimer(timer, Date.now());
    setTimer(next);
    saveTimerDraft(next);
    setNow(Date.now());
  }

  function requestStop() {
    if (!timer) return;
    setError(null);
    const result = stopTimer(timer, Date.now());
    setTimer(result.timer);
    saveTimerDraft(result.timer);
    setNow(Date.now());
    if (!result.session) {
      setError(result.reason);
      return;
    }
    setPending(result.session);
    setQuestions("0");
    setSessionNotes("");
  }

  async function savePending() {
    if (!pending || !timer) return;
    setBusy(true);
    setError(null);
    try {
      await api.post("/api/sessions", {
        subjectId: timer.subjectId,
        chapterId: timer.chapterId,
        startedAt: pending.startedAt,
        endedAt: pending.endedAt,
        durationMs: pending.durationMs,
        dateKey: pending.dateKey,
        questionsSolved: Math.max(0, Math.round(Number(questions) || 0)),
        notes: sessionNotes,
      });
      clearTimerDraft();
      setTimer(null);
      setPending(null);
      setNotice(`Saved ${formatDuration(pending.durationMs / 60_000)} of focused study.`);
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  function discard() {
    clearTimerDraft();
    setTimer(null);
    setPending(null);
    setQuestions("0");
    setSessionNotes("");
    setRecovered(false);
    setNotice("Session discarded. Nothing was recorded.");
  }

  async function removeSession() {
    if (!deleting) return;
    setBusy(true);
    setError(null);
    try {
      await api.delete(`/api/sessions/${deleting.id}`);
      setDeleting(null);
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  const todaySessions = sessions.filter((session) => session.dateKey === today);
  const weekSessions = sessions.filter((session) => session.dateKey >= addDays(today, -6));

  if (!loaded) {
    return (
      <div className="card">
        <div className="skeleton" style={{ width: "40%" }} />
        <div className="skeleton mt-sm" style={{ width: "70%", height: 60 }} />
      </div>
    );
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Focus timer</h1>
          <p className="lead mt-xs">
            Start a session, pause when you need to, and save the time when you are done.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setManualOpen(true)}>
          <Icon name="plus" size={15} /> Log past session
        </Button>
      </div>

      {recovered && timer ? (
        <div className="alert-info alert mt-md">
          <div className="between wrap">
            <span>
              Recovered an open session{subjectById.get(timer.subjectId) ? ` for ${subjectById.get(timer.subjectId)?.name}` : ""}.
              Elapsed time is calculated from real timestamps — review it before saving.
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={discard}>
              Discard
            </button>
          </div>
        </div>
      ) : null}

      {error ? <div className="alert mt-md">{error}</div> : null}
      {notice ? <div className="alert alert-success mt-md">{notice}</div> : null}

      <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.25fr) minmax(0, 1fr)" }}>
        <div className="stack" style={{ gap: 18 }}>
          <div className="card" style={{ padding: 28 }}>
            <div className="between">
              <span className="eyebrow">Focus session</span>
              <span
                className={`badge ${timer?.status === "running" ? "badge-green" : timer?.status === "paused" ? "badge-yellow" : "badge"}`}
              >
                {timer ? (timer.status === "running" ? "Running" : "Paused") : "Idle"}
              </span>
            </div>

            <div className="center" style={{ margin: "26px 0 22px" }}>
              <div
                className="timer-digits"
                style={{
                  fontSize: "clamp(46px, 8vw, 84px)",
                  color: timer ? "var(--on-dark)" : "var(--on-dark)",
                  lineHeight: 0.9,
                }}
                role="timer"
                aria-live="off"
                aria-label={`Elapsed ${formatClock(elapsed)}`}
              >
                {formatClock(elapsed)}
              </div>
              <p className="small muted mt-xs">
                {timer
                  ? `${subjectById.get(timer.subjectId)?.name ?? "Subject"}${timer.chapterId && chapterById.get(timer.chapterId) ? ` · ${chapterById.get(timer.chapterId)?.name}` : ""}`
                  : "Choose a subject and start when you are ready."}
              </p>
            </div>

            {!timer ? (
              <>
                <div className="form-grid">
                  <label className="field">
                    <span className="label">Subject</span>
                    <select
                      className="select"
                      value={subjectId}
                      onChange={(event) => {
                        setSubjectId(event.target.value);
                        setChapterId("");
                      }}
                    >
                      {subjects.length === 0 ? <option value="">No subjects</option> : null}
                      {subjects.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span className="label">Chapter (optional)</span>
                    <select
                      className="select"
                      value={chapterId}
                      onChange={(event) => setChapterId(event.target.value)}
                      disabled={!subjectId}
                    >
                      <option value="">No chapter</option>
                      {availableChapters.map((chapter) => (
                        <option key={chapter.id} value={chapter.id}>
                          {chapter.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <Button
                  block
                  size="lg"
                  className="mt-md"
                  onClick={start}
                  disabled={!canStart}
                >
                  <Icon name="play" size={16} /> Start focus session
                </Button>
                {subjects.length === 0 ? (
                  <p className="small muted center mt-sm">
                    Add a subject first.{" "}
                    <a href="/subjects" style={{ color: "var(--accent-blue)" }}>
                      Go to subjects
                    </a>
                  </p>
                ) : null}
              </>
            ) : (
              <>
                <div className="row" style={{ gap: 8, justifyContent: "center" }}>
                  {timer.status === "running" ? (
                    <Button variant="secondary" onClick={pause} size="lg">
                      <Icon name="pause" size={15} /> Pause
                    </Button>
                  ) : (
                    <Button onClick={resume} size="lg">
                      <Icon name="play" size={15} /> Resume
                    </Button>
                  )}
                  <Button variant="primary" onClick={requestStop} size="lg" disabled={busy}>
                    <Icon name="stop" size={15} /> Stop &amp; save
                  </Button>
                </div>
                <p className="tiny muted center mt-sm">
                  Changing subject mid-session is disabled so time is never attributed incorrectly.
                </p>
                <div className="center mt-xs">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      if (window.confirm("Discard this session without saving?")) discard();
                    }}
                  >
                    Discard session
                  </button>
                </div>
              </>
            )}
          </div>

          <div className="card card-tight">
            <div className="between">
              <span className="small body-strong">Today</span>
              <span className="tiny muted">
                {formatDuration(todayMinutes)} / {formatDuration(targetMinutes)} ·{" "}
                {todayQuestions}/{targetQuestions} questions
              </span>
            </div>
            <div className="progress mt-xs" style={{ height: 8 }}>
              <div
                className="progress-fill yellow"
                style={{ width: `${Math.min(100, targetMinutes > 0 ? (todayMinutes / targetMinutes) * 100 : 0)}%` }}
              />
            </div>
            <p className="tiny muted mt-xs">
              {todaySessions.length} session{todaySessions.length === 1 ? "" : "s"} today ·{" "}
              {weekSessions.length} in the last 7 days
            </p>
          </div>
        </div>

        <div className="stack" style={{ gap: 18 }}>
          <div className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Session history</h2>
                <p className="card-sub">Most recent first. Deleting a session updates analytics.</p>
              </div>
              <Icon name="clock" size={16} style={{ color: "var(--muted)" }} />
            </div>

            {sessions.length === 0 ? (
              <div className="empty" style={{ padding: "24px 14px" }}>
                <strong>No sessions saved yet.</strong>
                <span className="small">Finish a focus session and it appears here.</span>
              </div>
            ) : (
              <div style={{ maxHeight: 430, overflowY: "auto", marginRight: -6, paddingRight: 6 }}>
                {sessions.slice(0, 25).map((session) => {
                  const subject = subjectById.get(session.subjectId);
                  return (
                    <div key={session.id} className="list-row" style={{ alignItems: "center" }}>
                      <span
                        className="dot"
                        style={{ background: subject?.color ?? "var(--muted)", marginTop: 4 }}
                      />
                      <div className="grow">
                        <div className="between" style={{ gap: 6 }}>
                          <span style={{ fontSize: 14 }}>{subject?.name ?? "Deleted subject"}</span>
                          <span className="small body-strong">
                            {formatDuration(session.durationMs / 60_000)}
                          </span>
                        </div>
                        <div className="tiny muted mt-xs">
                          {formatDateKey(session.dateKey)}
                          {session.dateKey === today ? " · today" : ""}
                          {session.questionsSolved > 0
                            ? ` · ${session.questionsSolved} questions`
                            : ""}
                        </div>
                        {session.notes ? (
                          <p className="tiny muted mt-xs truncate" title={session.notes}>
                            {session.notes}
                          </p>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => setDeleting(session)}
                        aria-label="Delete session"
                      >
                        <Icon name="trash" size={13} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card card-soft">
            <h2 className="card-title">Why timestamps?</h2>
            <p className="small muted mt-xs">
              A counter that increments in the background drifts when a tab sleeps. This timer stores
              wall-clock start points and sums real elapsed time, so refreshes and restarts cannot
              inflate or lose minutes.
            </p>
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(pending)}
        title="Save study session"
        subtitle="Confirm the details while they are fresh."
        onClose={() => setPending(null)}
      >
        {pending ? (
          <div className="stack" style={{ gap: 14 }}>
            <div className="card card-soft" style={{ padding: 14 }}>
              <div className="between">
                <span className="small muted">Recorded time</span>
                <strong style={{ color: "var(--primary)" }}>
                  {formatDuration(pending.durationMs / 60_000)}
                </strong>
              </div>
              <div className="between mt-xs">
                <span className="small muted">Date</span>
                <span className="small">{formatDateKey(pending.dateKey, "long")}</span>
              </div>
            </div>
            <label className="field">
              <span className="label">Practice questions solved</span>
              <input
                className="input"
                type="number"
                min={0}
                max={1000}
                value={questions}
                onChange={(event) => setQuestions(event.target.value)}
              />
              <span className="hint">Counts toward your daily question target.</span>
            </label>
            <label className="field">
              <span className="label">Session notes (optional)</span>
              <textarea
                className="textarea"
                value={sessionNotes}
                onChange={(event) => setSessionNotes(event.target.value)}
                maxLength={3000}
                rows={3}
                placeholder="What did you cover? What still feels shaky?"
              />
            </label>
            {error ? <div className="alert">{error}</div> : null}
            <div className="row" style={{ justifyContent: "space-between" }}>
              <Button variant="secondary" onClick={discard} disabled={busy}>
                Discard
              </Button>
              <div className="row">
                <Button variant="secondary" onClick={() => setPending(null)} disabled={busy}>
                  Keep paused
                </Button>
                <Button onClick={() => void savePending()} disabled={busy}>
                  {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
                  Save session
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <ManualLogModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        subjects={subjects}
        chapters={chapters}
        today={today}
        onSaved={() => {
          setManualOpen(false);
          router.refresh();
        }}
        onError={setError}
      />

      <Modal
        open={Boolean(deleting)}
        title="Delete this session?"
        subtitle="This changes your recorded hours and analytics."
        onClose={() => setDeleting(null)}
      >
        {deleting ? (
          <div>
            <div className="card card-soft" style={{ padding: 14 }}>
              <div className="between">
                <span>{subjectById.get(deleting.subjectId)?.name ?? "Subject"}</span>
                <strong>{formatDuration(deleting.durationMs / 60_000)}</strong>
              </div>
              <div className="tiny muted mt-xs">{formatDateKey(deleting.dateKey, "long")}</div>
            </div>
            {error ? <div className="alert mt-sm">{error}</div> : null}
            <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
              <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => void removeSession()} disabled={busy}>
                {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
                Delete session
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}

function ManualLogModal({
  open,
  onClose,
  subjects,
  chapters,
  today,
  onSaved,
  onError,
}: {
  open: boolean;
  onClose: () => void;
  subjects: Subject[];
  chapters: Chapter[];
  today: string;
  onSaved: () => void;
  onError: (message: string) => void;
}) {
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const [chapterId, setChapterId] = useState("");
  const [date, setDate] = useState(today);
  const [minutes, setMinutes] = useState("60");
  const [questions, setQuestions] = useState("0");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDate(today);
      setLocalError(null);
      if (!subjects.some((subject) => subject.id === subjectId)) {
        setSubjectId(subjects[0]?.id ?? "");
        setChapterId("");
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const chapterOptions = chapters.filter((chapter) => chapter.subjectId === subjectId);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const durationMinutes = Number(minutes);
    if (!subjectId) {
      setLocalError("Choose a subject.");
      return;
    }
    if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
      setLocalError("Enter at least one minute.");
      return;
    }
    setBusy(true);
    setLocalError(null);
    try {
      const start = new Date(`${date}T12:00:00`);
      if (Number.isNaN(start.getTime())) throw new Error("Choose a valid date.");
      const end = new Date(start.getTime() + durationMinutes * 60_000);
      await api.post("/api/sessions", {
        subjectId,
        chapterId: chapterId || null,
        startedAt: start.toISOString(),
        endedAt: end.toISOString(),
        durationMs: Math.round(durationMinutes * 60_000),
        dateKey: date,
        questionsSolved: Math.max(0, Math.round(Number(questions) || 0)),
        notes,
      });
      onSaved();
    } catch (caught) {
      const message = errorMessage(caught);
      setLocalError(message);
      onError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal
      open={open}
      title="Log a past session"
      subtitle="For offline study or a timer you forgot to start."
      onClose={onClose}
    >
      <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
        <div className="form-grid">
          <label className="field">
            <span className="label">Subject</span>
            <select
              className="select"
              value={subjectId}
              onChange={(event) => {
                setSubjectId(event.target.value);
                setChapterId("");
              }}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Chapter</span>
            <select
              className="select"
              value={chapterId}
              onChange={(event) => setChapterId(event.target.value)}
            >
              <option value="">No chapter</option>
              {chapterOptions.map((chapter) => (
                <option key={chapter.id} value={chapter.id}>
                  {chapter.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Date</span>
            <input
              className="input"
              type="date"
              value={date}
              max={today}
              onChange={(event) => setDate(event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span className="label">Minutes studied</span>
            <input
              className="input"
              type="number"
              min={1}
              max={1440}
              value={minutes}
              onChange={(event) => setMinutes(event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span className="label">Questions solved</span>
            <input
              className="input"
              type="number"
              min={0}
              max={1000}
              value={questions}
              onChange={(event) => setQuestions(event.target.value)}
            />
          </label>
        </div>
        <label className="field">
          <span className="label">Notes</span>
          <textarea
            className="textarea"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            maxLength={3000}
          />
        </label>
        {localError ? <div className="alert">{localError}</div> : null}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <Button type="submit" disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
            Save session
          </Button>
        </div>
      </form>
    </Modal>
  );
}
