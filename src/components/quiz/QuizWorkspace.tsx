"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { useMutation } from "@/components/ui/useMutation";
import { api, errorMessage } from "@/lib/client";
import { formatDateKey } from "@/lib/dates";
import type { Chapter, QuizAttempt, QuizQuestion, Subject } from "@/lib/types";

interface ReviewItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  selectedIndex: number;
}

interface QuizWorkspaceProps {
  subjects: Subject[];
  chapters: Chapter[];
  questions: QuizQuestion[];
  attempts: QuizAttempt[];
  today: string;
  initialSubjectId?: string;
  initialChapterId?: string;
}

export function QuizWorkspace({
  subjects,
  chapters,
  questions,
  attempts,
  today,
  initialSubjectId,
  initialChapterId,
}: QuizWorkspaceProps) {
  const router = useRouter();
  const firstSubject =
    initialSubjectId && subjects.some((subject) => subject.id === initialSubjectId)
      ? initialSubjectId
      : (subjects[0]?.id ?? "");
  const firstChapter = (subjectId: string) => {
    const available = chapters
      .filter((chapter) => chapter.subjectId === subjectId)
      .sort((a, b) => a.order - b.order);
    const requested =
      subjectId === firstSubject && initialChapterId
        ? available.find((chapter) => chapter.id === initialChapterId)
        : undefined;
    return requested?.id ?? available[0]?.id ?? "";
  };

  const [tab, setTab] = useState<"take" | "bank">("take");
  const [takeSubjectId, setTakeSubjectId] = useState(firstSubject);
  const [takeChapterId, setTakeChapterId] = useState(firstChapter(firstSubject));
  const [bankSubjectId, setBankSubjectId] = useState(firstSubject);
  const [bankChapterId, setBankChapterId] = useState(firstChapter(firstSubject));
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [review, setReview] = useState<{ attempt: QuizAttempt; review: ReviewItem[] } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [deleting, setDeleting] = useState<QuizQuestion | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const { busy, error: bankError, run, reset, setError: setBankError } = useMutation();

  const takeChapters = chapters
    .filter((chapter) => chapter.subjectId === takeSubjectId)
    .sort((a, b) => a.order - b.order);
  const bankChapters = chapters
    .filter((chapter) => chapter.subjectId === bankSubjectId)
    .sort((a, b) => a.order - b.order);

  const chapterQuestions = useMemo(
    () =>
      questions
        .filter((question) => question.chapterId === takeChapterId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [questions, takeChapterId],
  );
  const chapterAttempts = useMemo(
    () =>
      attempts
        .filter((attempt) => attempt.chapterId === takeChapterId)
        .sort((a, b) => b.takenAt.localeCompare(a.takenAt)),
    [attempts, takeChapterId],
  );
  const bankQuestions = useMemo(
    () =>
      questions
        .filter((question) => question.chapterId === bankChapterId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [questions, bankChapterId],
  );

  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
  const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  const answeredCount = chapterQuestions.filter((question) => answers[question.id] !== undefined).length;
  const allAnswered = chapterQuestions.length > 0 && answeredCount === chapterQuestions.length;
  const bestAttempt = chapterAttempts.length
    ? Math.max(
        ...chapterAttempts.map((attempt) =>
          Math.round((attempt.correct / Math.max(1, attempt.total)) * 100),
        ),
      )
    : null;

  function pickTakeSubject(value: string) {
    setTakeSubjectId(value);
    setTakeChapterId(firstChapter(value));
    setAnswers({});
    setReview(null);
    setError(null);
  }

  function pickTakeChapter(value: string) {
    setTakeChapterId(value);
    setAnswers({});
    setReview(null);
    setError(null);
  }

  function pickBankSubject(value: string) {
    setBankSubjectId(value);
    setBankChapterId(firstChapter(value));
  }

  async function submit() {
    if (!takeChapterId) return;
    if (!allAnswered) {
      setError("Answer every question before submitting.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const payload = await api.post<{ attempt: QuizAttempt; review: ReviewItem[] }>(
        "/api/quiz/attempts",
        {
          chapterId: takeChapterId,
          dateKey: today,
          answers: chapterQuestions.map((question) => ({
            questionId: question.id,
            selectedIndex: answers[question.id],
          })),
        },
      );
      setReview(payload);
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    setAnswers({});
    setReview(null);
    setError(null);
  }

  async function removeQuestion() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/api/quiz/questions/${deleting.id}`);
      setDeleting(null);
      router.refresh();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setDeleteBusy(false);
    }
  }

  if (subjects.length === 0 || chapters.length === 0) {
    return (
      <>
        <div>
          <h1 className="page-title">Quiz &amp; self-test</h1>
          <p className="lead mt-xs">
            Write your own questions, then test recall under honest scoring.
          </p>
        </div>
        <div className="empty mt-lg">
          <strong>Add a subject and chapter first.</strong>
          <span className="small">
            Questions must belong to a real chapter so attempts can be linked to your syllabus.
          </span>
          <a href="/subjects" className="btn btn-primary btn-sm mt-sm">
            Go to subjects
          </a>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="between wrap">
        <div>
          <h1 className="page-title">Quiz &amp; self-test</h1>
          <p className="lead mt-xs">
            Build a question bank for your own chapters and let every attempt be scored for real.
          </p>
        </div>
        <div className="tabs" role="tablist" aria-label="Quiz sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "take"}
            className={`tab${tab === "take" ? " tab-active" : ""}`}
            onClick={() => setTab("take")}
          >
            Take quiz
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "bank"}
            className={`tab${tab === "bank" ? " tab-active" : ""}`}
            onClick={() => setTab("bank")}
          >
            Question bank ({questions.length})
          </button>
        </div>
      </div>

      {tab === "take" ? (
        <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 1fr)" }}>
          <div className="stack" style={{ gap: 18 }}>
            <div className="card card-tight">
              <div className="form-grid">
                <label className="field">
                  <span className="label">Subject</span>
                  <select
                    className="select"
                    value={takeSubjectId}
                    onChange={(event) => pickTakeSubject(event.target.value)}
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
                    value={takeChapterId}
                    onChange={(event) => pickTakeChapter(event.target.value)}
                  >
                    {takeChapters.length === 0 ? <option value="">No chapters</option> : null}
                    {takeChapters.map((chapter) => (
                      <option key={chapter.id} value={chapter.id}>
                        {chapter.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {error ? <div className="alert">{error}</div> : null}

            {review ? (
              <div className="card">
                <div className="between wrap">
                  <div>
                    <span className="eyebrow">Result</span>
                    <h2 className="card-title mt-xs">
                      {Math.round((review.attempt.correct / Math.max(1, review.attempt.total)) * 100)}% ·{" "}
                      {review.attempt.correct}/{review.attempt.total} correct
                    </h2>
                    <p className="card-sub">
                      {chapterById.get(takeChapterId)?.name ?? "Chapter"} ·{" "}
                      {formatDateKey(review.attempt.dateKey, "long")}
                    </p>
                  </div>
                  <div className="row">
                    <Button variant="secondary" onClick={retake}>
                      <Icon name="refresh" size={14} /> Take again
                    </Button>
                    <Button
                      onClick={() => {
                        setTab("bank");
                        setBankSubjectId(takeSubjectId);
                        setBankChapterId(takeChapterId);
                      }}
                    >
                      <Icon name="plus" size={14} /> Add questions
                    </Button>
                  </div>
                </div>

                <div className="stack mt-lg" style={{ gap: 12 }}>
                  {review.review.map((item, index) => {
                    const correct = item.selectedIndex === item.correctIndex;
                    return (
                      <div
                        key={item.id}
                        className="card card-tight"
                        style={{
                          background: "var(--surface-soft)",
                          borderColor: correct ? "rgba(34,197,94,0.35)" : "rgba(239,68,68,0.35)",
                        }}
                      >
                        <div className="row wrap" style={{ gap: 8 }}>
                          <span className={`badge ${correct ? "badge-green" : "badge-red"}`}>
                            {correct ? "Correct" : "Missed"}
                          </span>
                          <strong style={{ fontSize: 14 }}>
                            {index + 1}. {item.prompt}
                          </strong>
                        </div>
                        <div className="stack mt-sm" style={{ gap: 5 }}>
                          {item.options.map((option, optionIndex) => {
                            const isCorrect = optionIndex === item.correctIndex;
                            const isSelected = optionIndex === item.selectedIndex;
                            return (
                              <div
                                key={optionIndex}
                                className="between tiny"
                                style={{
                                  padding: "7px 10px",
                                  borderRadius: 7,
                                  background: isCorrect
                                    ? "rgba(34,197,94,0.08)"
                                    : isSelected
                                      ? "rgba(239,68,68,0.08)"
                                      : "transparent",
                                  border: `1px solid ${
                                    isCorrect
                                      ? "rgba(34,197,94,0.35)"
                                      : isSelected
                                        ? "rgba(239,68,68,0.35)"
                                        : "var(--hairline)"
                                  }`,
                                }}
                              >
                                <span>
                                  <span className="mono muted" style={{ marginRight: 8 }}>
                                    {String.fromCharCode(65 + optionIndex)}
                                  </span>
                                  {option}
                                </span>
                                {isCorrect ? (
                                  <span style={{ color: "var(--emerald)" }}>correct</span>
                                ) : isSelected ? (
                                  <span style={{ color: "var(--rose)" }}>your answer</span>
                                ) : null}
                              </div>
                            );
                          })}
                        </div>
                        {item.explanation ? (
                          <p className="tiny muted mt-sm" style={{ whiteSpace: "pre-wrap" }}>
                            {item.explanation}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : chapterQuestions.length === 0 ? (
              <div className="empty">
                <strong>No questions for this chapter yet.</strong>
                <span className="small">
                  Write 3–5 questions with one correct option. They stay editable in the question
                  bank.
                </span>
                <Button
                  className="mt-sm"
                  onClick={() => {
                    setTab("bank");
                    setBankSubjectId(takeSubjectId);
                    setBankChapterId(takeChapterId);
                    reset();
                    setAddOpen(true);
                  }}
                >
                  <Icon name="plus" size={14} /> Write first question
                </Button>
              </div>
            ) : (
              <div className="card">
                <div className="between">
                  <div>
                    <h2 className="card-title">
                      {chapterById.get(takeChapterId)?.name ?? "Chapter"}
                    </h2>
                    <p className="card-sub">
                      {chapterQuestions.length} question{chapterQuestions.length === 1 ? "" : "s"} ·
                      answer all to submit
                    </p>
                  </div>
                  <span className="badge badge-blue">
                    {answeredCount}/{chapterQuestions.length} answered
                  </span>
                </div>

                <div className="progress mt-sm" style={{ height: 6 }}>
                  <div
                    className="progress-fill"
                    style={{ width: `${(answeredCount / chapterQuestions.length) * 100}%` }}
                  />
                </div>

                <div className="stack mt-lg" style={{ gap: 22 }}>
                  {chapterQuestions.map((question, index) => (
                    <div key={question.id}>
                      <div className="row" style={{ gap: 8, alignItems: "flex-start" }}>
                        <span className="badge" style={{ marginTop: 1 }}>
                          {index + 1}
                        </span>
                        <p style={{ fontSize: 15, fontWeight: 500, lineHeight: 1.45 }}>
                          {question.prompt}
                        </p>
                      </div>
                      <div className="stack mt-sm" style={{ gap: 6 }}>
                        {question.options.map((option, optionIndex) => {
                          const selected = answers[question.id] === optionIndex;
                          return (
                            <label
                              key={optionIndex}
                              className="check"
                              style={{
                                padding: "9px 12px",
                                borderRadius: 10,
                                border: `1px solid ${
                                  selected ? "rgba(31, 85, 241, 0.52)" : "var(--hairline)"
                                }`,
                                background: selected
                                  ? "rgba(31, 85, 241, 0.06)"
                                  : "var(--surface-soft)",
                                cursor: "pointer",
                                alignItems: "flex-start",
                              }}
                            >
                              <input
                                type="radio"
                                name={`question-${question.id}`}
                                checked={selected}
                                onChange={() =>
                                  setAnswers((current) => ({ ...current, [question.id]: optionIndex }))
                                }
                                style={{ marginTop: 3 }}
                              />
                              <span className="small">
                                <span className="mono muted" style={{ marginRight: 7 }}>
                                  {String.fromCharCode(65 + optionIndex)}
                                </span>
                                {option}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="between wrap mt-lg">
                  <span className="tiny muted">
                    Attempts are scored locally from your stored questions. No guessing penalty.
                  </span>
                  <Button onClick={() => void submit()} disabled={submitting || !allAnswered}>
                    {submitting ? <span className="spinner" /> : <Icon name="check" size={14} />}
                    Submit quiz
                  </Button>
                </div>
                {!allAnswered ? (
                  <p className="tiny muted mt-xs">
                    {chapterQuestions.length - answeredCount} question
                    {chapterQuestions.length - answeredCount === 1 ? "" : "s"} still unanswered.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <div className="card">
              <div className="between">
                <h2 className="card-title">Chapter form</h2>
                {bestAttempt !== null ? (
                  <span className="badge badge-yellow">Best {bestAttempt}%</span>
                ) : null}
              </div>
              {chapterAttempts.length === 0 ? (
                <p className="small muted mt-sm">
                  No attempts yet for this chapter. A score appears only after you submit.
                </p>
              ) : (
                <div className="stack mt-sm" style={{ gap: 8 }}>
                  {chapterAttempts.slice(0, 6).map((attempt) => {
                    const percent = Math.round((attempt.correct / Math.max(1, attempt.total)) * 100);
                    return (
                      <div
                        key={attempt.id}
                        className="card card-tight"
                        style={{ background: "var(--surface-soft)", padding: 11 }}
                      >
                        <div className="between">
                          <span className="small">
                            {formatDateKey(attempt.dateKey, "long")}
                          </span>
                          <span
                            className="small body-strong"
                            style={{ color: percent >= 70 ? "var(--emerald)" : percent >= 40 ? "var(--accent-blue)" : "var(--rose)" }}
                          >
                            {percent}%
                          </span>
                        </div>
                        <div className="tiny muted mt-xs">
                          {attempt.correct}/{attempt.total} correct ·{" "}
                          {new Date(attempt.takenAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card card-soft">
              <h2 className="card-title">Why self-test?</h2>
              <p className="small muted mt-xs">
                Re-reading feels productive; retrieval is what actually builds recall. Write
                questions from memory, then test yourself two days later — the tracker schedules that
                reminder when you complete a chapter.
              </p>
            </div>

            <div className="card">
              <h2 className="card-title">Bank coverage</h2>
              <div className="stack mt-sm" style={{ gap: 7 }}>
                {takeChapters.length === 0 ? (
                  <p className="small muted">This subject has no chapters.</p>
                ) : (
                  takeChapters.map((chapter) => {
                    const count = questions.filter((question) => question.chapterId === chapter.id)
                      .length;
                    return (
                      <div key={chapter.id} className="between tiny">
                        <span className="truncate" style={{ maxWidth: 190 }}>
                          {chapter.name}
                        </span>
                        <span className={count === 0 ? "muted" : ""}>
                          {count} q
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-lg">
          <div className="card card-tight">
            <div className="between wrap" style={{ gap: 10 }}>
              <div className="row wrap" style={{ gap: 8 }}>
                <label className="field" style={{ minWidth: 170 }}>
                  <span className="tiny muted">Subject</span>
                  <select
                    className="select input-sm"
                    value={bankSubjectId}
                    onChange={(event) => pickBankSubject(event.target.value)}
                  >
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field" style={{ minWidth: 200 }}>
                  <span className="tiny muted">Chapter</span>
                  <select
                    className="select input-sm"
                    value={bankChapterId}
                    onChange={(event) => setBankChapterId(event.target.value)}
                  >
                    {bankChapters.length === 0 ? <option value="">No chapters</option> : null}
                    {bankChapters.map((chapter) => (
                      <option key={chapter.id} value={chapter.id}>
                        {chapter.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <Button
                onClick={() => {
                  reset();
                  setBankError(null);
                  setAddOpen(true);
                }}
                disabled={!bankChapterId}
              >
                <Icon name="plus" size={15} /> Add question
              </Button>
            </div>
          </div>

          {bankError ? <div className="alert mt-md">{bankError}</div> : null}
          {error ? <div className="alert mt-md">{error}</div> : null}

          {bankQuestions.length === 0 ? (
            <div className="empty mt-lg">
              <strong>No questions in this chapter yet.</strong>
              <span className="small">
                Add a prompt, 2–6 options and mark the correct one. Questions are editable only by
                deleting and re-adding.
              </span>
              <Button className="mt-sm" onClick={() => setAddOpen(true)} disabled={!bankChapterId}>
                Write a question
              </Button>
            </div>
          ) : (
            <div className="stack mt-lg" style={{ gap: 10 }}>
              {bankQuestions.map((question, index) => (
                <div key={question.id} className="card card-tight" style={{ padding: 16 }}>
                  <div className="between wrap" style={{ gap: 10 }}>
                    <div className="grow">
                      <div className="row" style={{ gap: 7 }}>
                        <span className="mono tiny muted">{String(index + 1).padStart(2, "0")}</span>
                        <strong style={{ fontSize: 14 }}>{question.prompt}</strong>
                      </div>
                      <div className="stack mt-sm" style={{ gap: 4 }}>
                        {question.options.map((option, optionIndex) => (
                          <div
                            key={optionIndex}
                            className="tiny"
                            style={{
                              color:
                                optionIndex === question.correctIndex
                                  ? "var(--emerald)"
                                  : "var(--body)",
                            }}
                          >
                            <span className="mono muted" style={{ marginRight: 7 }}>
                              {String.fromCharCode(65 + optionIndex)}
                            </span>
                            {option}
                            {optionIndex === question.correctIndex ? (
                              <Icon
                                name="check"
                                size={12}
                                style={{ display: "inline-block", marginLeft: 6, verticalAlign: "-1px" }}
                              />
                            ) : null}
                          </div>
                        ))}
                      </div>
                      {question.explanation ? (
                        <p className="tiny muted mt-sm">{question.explanation}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => setDeleting(question)}
                      aria-label="Delete question"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <Modal
        open={addOpen}
        title="Add quiz question"
        subtitle={`${subjectById.get(bankSubjectId)?.name ?? "Subject"} · ${
          chapterById.get(bankChapterId)?.name ?? "Chapter"
        }`}
        onClose={() => setAddOpen(false)}
        wide
      >
        <QuestionForm
          busy={busy}
          error={bankError}
          onCancel={() => setAddOpen(false)}
          onSubmit={async (values) => {
            if (!bankSubjectId || !bankChapterId) return;
            const done = await run(
              () =>
                api.post("/api/quiz/questions", {
                  subjectId: bankSubjectId,
                  chapterId: bankChapterId,
                  prompt: values.prompt,
                  options: values.options,
                  correctIndex: values.correctIndex,
                  explanation: values.explanation,
                }),
              { successMessage: "Question added." },
            );
            if (done) {
              setAddOpen(false);
              setTab("bank");
            }
          }}
        />
      </Modal>

      <Modal
        open={Boolean(deleting)}
        title="Delete this question?"
        subtitle="Existing attempts keep their recorded score, but the question cannot be reviewed later."
        onClose={() => setDeleting(null)}
      >
        {deleting ? <p className="small muted">{deleting.prompt}</p> : null}
        {error ? <div className="alert mt-sm">{error}</div> : null}
        <div className="row mt-md" style={{ justifyContent: "flex-end" }}>
          <Button variant="secondary" onClick={() => setDeleting(null)} disabled={deleteBusy}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => void removeQuestion()} disabled={deleteBusy}>
            {deleteBusy ? <span className="spinner" /> : <Icon name="trash" size={14} />}
            Delete question
          </Button>
        </div>
      </Modal>
    </>
  );
}

function QuestionForm({
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onSubmit: (values: {
    prompt: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }) => void | Promise<void>;
}) {
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  function updateOption(index: number, value: string) {
    setOptions((current) => current.map((option, position) => (position === index ? value : option)));
  }

  function removeOption(index: number) {
    if (options.length <= 2) return;
    setOptions((current) => current.filter((_, position) => position !== index));
    setCorrectIndex((current) => {
      if (index === current) return 0;
      return index < current ? current - 1 : current;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const cleaned = options.map((option) => option.trim());
    if (!prompt.trim()) {
      setLocalError("Write the question prompt.");
      return;
    }
    if (cleaned.some((option) => !option)) {
      setLocalError("Fill every option or remove the empty ones.");
      return;
    }
    if (cleaned.length < 2) {
      setLocalError("At least two options are required.");
      return;
    }
    if (correctIndex >= cleaned.length) {
      setLocalError("Mark one of the filled options as correct.");
      return;
    }
    setLocalError(null);
    await onSubmit({
      prompt: prompt.trim(),
      options: cleaned,
      correctIndex,
      explanation: explanation.trim(),
    });
  }

  return (
    <form onSubmit={submit} className="stack" style={{ gap: 14 }}>
      <label className="field">
        <span className="label">Question</span>
        <textarea
          className="textarea"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          placeholder="e.g. What is the derivative of sin x?"
          rows={2}
          maxLength={1000}
          required
        />
      </label>

      <div className="field">
        <span className="label">Options — mark the correct one</span>
        <div className="stack" style={{ gap: 7 }}>
          {options.map((option, index) => (
            <div key={index} className="row" style={{ gap: 8 }}>
              <label className="check" style={{ padding: "7px 9px", border: "1px solid var(--hairline)", borderRadius: 8 }}>
                <input
                  type="radio"
                  name="correct-option"
                  checked={correctIndex === index}
                  onChange={() => setCorrectIndex(index)}
                  aria-label={`Mark option ${String.fromCharCode(65 + index)} as correct`}
                />
                <span className="mono tiny">{String.fromCharCode(65 + index)}</span>
              </label>
              <input
                className="input input-sm grow"
                value={option}
                onChange={(event) => updateOption(index, event.target.value)}
                placeholder={`Option ${String.fromCharCode(65 + index)}`}
                maxLength={300}
              />
              <button
                type="button"
                className="icon-btn"
                onClick={() => removeOption(index)}
                disabled={options.length <= 2}
                aria-label={`Remove option ${String.fromCharCode(65 + index)}`}
              >
                <Icon name="close" size={14} />
              </button>
            </div>
          ))}
        </div>
        {options.length < 6 ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="mt-sm"
            onClick={() => setOptions((current) => [...current, ""])}
          >
            <Icon name="plus" size={13} /> Add option
          </Button>
        ) : null}
      </div>

      <label className="field">
        <span className="label">Explanation (shown after submission)</span>
        <textarea
          className="textarea"
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
          placeholder="Why is this answer correct?"
          rows={3}
          maxLength={2000}
        />
      </label>

      {localError ? <div className="alert">{localError}</div> : null}
      {error ? <div className="alert">{error}</div> : null}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? <span className="spinner" /> : <Icon name="check" size={14} />}
          Save question
        </Button>
      </div>
    </form>
  );
}
