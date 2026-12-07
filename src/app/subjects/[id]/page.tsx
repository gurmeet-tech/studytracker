import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChapterManager } from "@/components/subjects/ChapterManager";
import { Icon } from "@/components/ui/Icon";
import { syllabusStats } from "@/lib/analytics";
import { dateKey, formatDateKey, formatDuration } from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const subject = db.subjects.find((item) => item.id === id);
  if (!subject) notFound();

  const chapters = db.chapters.filter((chapter) => chapter.subjectId === id);
  const syllabus = syllabusStats(chapters);
  const subjectSessions = db.sessions
    .filter((session) => session.subjectId === id)
    .sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  const minutes = subjectSessions.reduce((sum, session) => sum + session.durationMs / 60_000, 0);
  const questions = subjectSessions.reduce((sum, session) => sum + session.questionsSolved, 0);
  const notes = db.notes.filter((note) => note.subjectId === id);
  const attempts = db.quizAttempts.filter((attempt) => attempt.subjectId === id);
  const bestQuiz = attempts.length
    ? attempts.reduce(
        (best, attempt) =>
          attempt.correct / Math.max(1, attempt.total) > best.correct / Math.max(1, best.total)
            ? attempt
            : best,
        attempts[0],
      )
    : null;
  const today = dateKey(new Date());

  return (
    <main className="page">
      <div className="container">
        <ChapterManager subject={subject} chapters={chapters} />

        <div className="grid-4 mt-lg">
          <div className="card card-tight">
            <span className="eyebrow">Syllabus</span>
            <div className="mt-xs" style={{ fontSize: 32, fontWeight: 700, color: "var(--primary)" }}>
              {syllabus.progress}%
            </div>
            <p className="tiny muted">
              {syllabus.completed} completed · {syllabus.inProgress} in progress ·{" "}
              {syllabus.notStarted} untouched
            </p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">Time logged</span>
            <div className="mt-xs" style={{ fontSize: 32, fontWeight: 700 }}>
              {formatDuration(minutes)}
            </div>
            <p className="tiny muted">
              {subjectSessions.length} session{subjectSessions.length === 1 ? "" : "s"} ·{" "}
              {questions} questions
            </p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">Daily target</span>
            <div className="mt-xs" style={{ fontSize: 32, fontWeight: 700 }}>
              {subject.targetMinutes ?? 0}
              <span className="small muted"> min</span>
            </div>
            <p className="tiny muted">
              {subject.targetQuestions ? `${subject.targetQuestions} questions/day` : "No question target"}
            </p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">Best self-test</span>
            <div className="mt-xs" style={{ fontSize: 32, fontWeight: 700, color: "var(--primary)" }}>
              {bestQuiz ? `${Math.round((bestQuiz.correct / Math.max(1, bestQuiz.total)) * 100)}%` : "—"}
            </div>
            <p className="tiny muted">
              {attempts.length
                ? `${attempts.length} attempt${attempts.length === 1 ? "" : "s"} logged`
                : "No quiz attempts yet"}
            </p>
          </div>
        </div>

        <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 1fr)" }}>
          <div className="card">
            <div className="card-head">
              <div>
                <h2 className="card-title">Recent sessions</h2>
                <p className="card-sub">Actual timer history for this subject.</p>
              </div>
              <Link href="/timer" className="btn btn-secondary btn-sm">
                <Icon name="play" size={12} /> Study
              </Link>
            </div>
            {subjectSessions.length === 0 ? (
              <div className="empty" style={{ padding: "24px 14px" }}>
                <strong>No sessions yet.</strong>
                <span className="small">Start the timer and this list fills itself.</span>
              </div>
            ) : (
              <div>
                {subjectSessions.slice(0, 6).map((session) => (
                  <div key={session.id} className="list-row" style={{ alignItems: "center" }}>
                    <div className="grow">
                      <div className="row wrap" style={{ gap: 6 }}>
                        <span style={{ fontSize: 14 }}>
                          {formatDateKey(session.dateKey, "long")}
                        </span>
                        {session.dateKey === today ? <span className="badge badge-yellow">Today</span> : null}
                      </div>
                      <div className="tiny muted mt-xs">
                        {chapterName(chapters, session.chapterId)}
                        {session.questionsSolved > 0 ? ` · ${session.questionsSolved} questions` : ""}
                      </div>
                    </div>
                    <span className="small body-strong nowrap">
                      {formatDuration(session.durationMs / 60_000)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Notes</h2>
                  <p className="card-sub">Saved notes linked to this paper.</p>
                </div>
                <Link href={`/notes?subject=${subject.id}`} className="btn btn-secondary btn-sm">
                  Open
                </Link>
              </div>
              {notes.length === 0 ? (
                <p className="small muted">No notes yet. Write one while the chapter is fresh.</p>
              ) : (
                <div>
                  {notes.slice(0, 4).map((note) => (
                    <Link key={note.id} href={`/notes?subject=${subject.id}`} className="list-row" style={{ display: "flex" }}>
                      <div className="grow">
                        <div style={{ fontSize: 14 }}>{note.title}</div>
                        <div className="tiny muted mt-xs">
                          Updated {formatDateKey(note.updatedAt.slice(0, 10))}
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Self-test</h2>
                  <p className="card-sub">Questions and attempts for this subject.</p>
                </div>
                <Icon name="quiz" size={16} style={{ color: "var(--primary)" }} />
              </div>
              <Link href={`/quiz?subject=${subject.id}`} className="btn btn-primary btn-sm btn-block">
                Open quiz workspace
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function chapterName(
  chapters: Array<{ id: string; name: string }>,
  chapterId: string | null,
): string {
  if (!chapterId) return "No chapter selected";
  return chapters.find((chapter) => chapter.id === chapterId)?.name ?? "Chapter removed";
}
