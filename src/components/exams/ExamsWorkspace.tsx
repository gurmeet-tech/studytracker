"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import { api } from "@/lib/client";
import { daysBetween, formatDateKey } from "@/lib/dates";
import type { Exam, ExamType, Subject } from "@/lib/types";

interface ExamsWorkspaceProps {
  exams: Exam[];
  subjects: Subject[];
  progress: Record<string, number>;
  today: string;
}

interface ExamForm {
  title: string;
  subjectId: string;
  date: string;
  startTime: string;
  type: ExamType;
  notes: string;
}

const TYPE_LABEL: Record<ExamType, string> = {
  unit: "Unit test",
  midterm: "Mid-term",
  preboard: "Pre-board",
  board: "Board exam",
  mock: "Mock test",
  other: "Other",
};

function emptyForm(today: string): ExamForm {
  return { title: "", subjectId: "", date: today, startTime: "", type: "unit", notes: "" };
}

export function ExamsWorkspace({ exams, subjects, progress, today }: ExamsWorkspaceProps) {
  const { busy, error, run, reset } = useMutation();
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Exam | null>(null);
  const [deleting, setDeleting] = useState<Exam | null>(null);
  const [form, setForm] = useState<ExamForm>(emptyForm(today));

  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
  const upcoming = exams
    .filter((exam) => exam.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const past = exams
    .filter((exam) => exam.date < today)
    .sort((a, b) => b.date.localeCompare(a.date));

  function openAdd() {
    reset();
    setForm(emptyForm(today));
    setAddOpen(true);
  }

  function openEdit(exam: Exam) {
    reset();
    setForm({
      title: exam.title,
      subjectId: exam.subjectId ?? "",
      date: exam.date,
      startTime: exam.startTime ?? "",
      type: exam.type,
      notes: exam.notes,
    });
    setEditing(exam);
  }

  function payload() {
    return {
      title: form.title.trim(),
      subjectId: form.subjectId || null,
      date: form.date,
      startTime: form.startTime || null,
      type: form.type,
      notes: form.notes,
    };
  }

  async function create(event: React.FormEvent) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const done = await run(() => api.post("/api/exams", payload()), {
      successMessage: "Exam added.",
    });
    if (done) setAddOpen(false);
  }

  async function update(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || !form.title.trim()) return;
    const done = await run(() => api.patch(`/api/exams/${editing.id}`, payload()), {
      successMessage: "Exam updated.",
    });
    if (done) setEditing(null);
  }

  async function remove() {
    if (!deleting) return;
    const done = await run(() => api.delete(`/api/exams/${deleting.id}`), {
      successMessage: "Exam deleted.",
    });
    if (done) setDeleting(null);
  }

  const nextExam = upcoming[0] ?? null;

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Exams</h1>
          <p className="lead mt-xs">
            Deadlines with real days remaining, and preparation measured from actual syllabus progress.
          </p>
        </div>
        <Button onClick={openAdd}>
          <Icon name="plus" size={15} /> Add exam
        </Button>
      </div>

      {error ? <div className="alert mt-md">{error}</div> : null}

      {nextExam ? (
        <div className="hero mt-lg" style={{ padding: 24 }}>
          <div className="between wrap" style={{ gap: 18 }}>
            <div>
              <span className="eyebrow">Next exam</span>
              <h2 className="section-title mt-xs">{nextExam.title}</h2>
              <p className="small muted mt-xs">
                {formatDateKey(nextExam.date, "long")}
                {nextExam.startTime ? ` · ${nextExam.startTime}` : ""}
                {nextExam.subjectId && subjectById.get(nextExam.subjectId)
                  ? ` · ${subjectById.get(nextExam.subjectId)?.name}`
                  : ""}
              </p>
              {nextExam.notes ? <p className="small mt-xs muted">{nextExam.notes}</p> : null}
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="countdown">{daysBetween(today, nextExam.date)}</div>
              <div className="stat-label">
                day{daysBetween(today, nextExam.date) === 1 ? "" : "s"} left
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="empty mt-lg">
          <strong>No upcoming exams.</strong>
          <span className="small">Add your next test or board exam to start a countdown.</span>
        </div>
      )}

      <section className="mt-xl">
        <h2 className="section-title">Upcoming schedule</h2>
        {upcoming.length === 0 ? (
          <p className="small muted mt-sm">Nothing scheduled yet.</p>
        ) : (
          <div className="stack mt-sm" style={{ gap: 10 }}>
            {upcoming.map((exam) => {
              const days = daysBetween(today, exam.date);
              const subject = exam.subjectId ? subjectById.get(exam.subjectId) : null;
              const preparation = exam.subjectId ? progress[exam.subjectId] ?? 0 : null;
              return (
                <div key={exam.id} className="card card-tight" style={{ padding: 16 }}>
                  <div className="between wrap" style={{ gap: 12 }}>
                    <div className="grow">
                      <div className="row wrap" style={{ gap: 8 }}>
                        <strong style={{ fontSize: 15 }}>{exam.title}</strong>
                        <span className="badge">{TYPE_LABEL[exam.type]}</span>
                        {subject ? (
                          <span className="chip" style={{ padding: "2px 8px" }}>
                            <span className="dot" style={{ background: subject.color, width: 6, height: 6 }} />
                            {subject.name}
                          </span>
                        ) : null}
                      </div>
                      <div className="row wrap tiny muted mt-xs" style={{ gap: 10 }}>
                        <span>{formatDateKey(exam.date, "long")}</span>
                        {exam.startTime ? <span>· {exam.startTime}</span> : null}
                        <span>· {days === 0 ? "Today" : `${days} day${days === 1 ? "" : "s"} left`}</span>
                      </div>
                      {preparation !== null ? (
                        <div className="row mt-xs" style={{ gap: 10 }}>
                          <div className="progress grow" style={{ height: 6, maxWidth: 280 }}>
                            <div className="progress-fill" style={{ width: `${preparation}%` }} />
                          </div>
                          <span className="tiny muted nowrap">{preparation}% syllabus ready</span>
                        </div>
                      ) : null}
                    </div>
                    <div className="row" style={{ gap: 2 }}>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => openEdit(exam)}
                        aria-label={`Edit ${exam.title}`}
                      >
                        <Icon name="edit" size={14} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => {
                          reset();
                          setDeleting(exam);
                        }}
                        aria-label={`Delete ${exam.title}`}
                      >
                        <Icon name="trash" size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {past.length > 0 ? (
        <section className="mt-xl">
          <h2 className="section-title">Past exams</h2>
          <div className="card mt-sm" style={{ padding: "4px 18px" }}>
            {past.map((exam) => {
              const subject = exam.subjectId ? subjectById.get(exam.subjectId) : null;
              return (
                <div key={exam.id} className="list-row" style={{ alignItems: "center" }}>
                  <div className="grow">
                    <div style={{ fontSize: 14, opacity: 0.7 }}>{exam.title}</div>
                    <div className="tiny muted mt-xs">
                      {formatDateKey(exam.date, "long")}
                      {subject ? ` · ${subject.name}` : ""}
                    </div>
                  </div>
                  <span className="badge">{TYPE_LABEL[exam.type]}</span>
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setDeleting(exam)}
                    aria-label={`Delete ${exam.title}`}
                  >
                    <Icon name="trash" size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <Modal open={addOpen} title="Add exam" subtitle="Track the date and preparation together." onClose={() => setAddOpen(false)}>
        <ExamFields form={form} setForm={setForm} subjects={subjects} busy={busy} error={error} submitLabel="Add exam" onSubmit={create} />
      </Modal>

      <Modal open={Boolean(editing)} title="Edit exam" subtitle="Changes apply immediately." onClose={() => setEditing(null)}>
        <ExamFields form={form} setForm={setForm} subjects={subjects} busy={busy} error={error} submitLabel="Save changes" onSubmit={update} />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title={`Delete “${deleting?.title ?? "exam"}”?`}
        onClose={() => setDeleting(null)}
        subtitle="The date and preparation link will be removed."
      >
        {error ? <div className="alert">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy}>
            {busy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete exam
          </Button>
        </div>
      </Modal>
    </>
  );
}

function ExamFields({
  form,
  setForm,
  subjects,
  busy,
  error,
  submitLabel,
  onSubmit,
}: {
  form: ExamForm;
  setForm: React.Dispatch<React.SetStateAction<ExamForm>>;
  subjects: Subject[];
  busy: boolean;
  error: string | null;
  submitLabel: string;
  onSubmit: (event: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span className="label">Exam title</span>
        <input
          className="input"
          value={form.title}
          onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
          placeholder="e.g. Physics Pre-board"
          maxLength={120}
          required
        />
      </label>

      <div className="form-grid">
        <label className="field">
          <span className="label">Subject</span>
          <select
            className="select"
            value={form.subjectId}
            onChange={(event) => setForm((current) => ({ ...current, subjectId: event.target.value }))}
          >
            <option value="">No subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Type</span>
          <select
            className="select"
            value={form.type}
            onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as ExamType }))}
          >
            {(Object.keys(TYPE_LABEL) as ExamType[]).map((type) => (
              <option key={type} value={type}>
                {TYPE_LABEL[type]}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Date</span>
          <input
            className="input"
            type="date"
            value={form.date}
            onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))}
            required
          />
        </label>
        <label className="field">
          <span className="label">Start time (optional)</span>
          <input
            className="input"
            type="time"
            value={form.startTime}
            onChange={(event) => setForm((current) => ({ ...current, startTime: event.target.value }))}
          />
        </label>
      </div>

      <label className="field">
        <span className="label">Notes</span>
        <textarea
          className="textarea"
          value={form.notes}
          onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
          placeholder="Syllabus covered, room number, revision focus…"
          maxLength={3000}
          rows={3}
        />
      </label>

      {error ? <div className="alert">{error}</div> : null}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
