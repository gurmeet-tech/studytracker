import Link from "next/link";
import { OnboardingDialog } from "@/components/OnboardingDialog";
import { CommitCard } from "@/components/dashboard/CommitCard";
import { PlanQuick } from "@/components/dashboard/PlanQuick";
import { TodayTasks } from "@/components/dashboard/TodayTasks";
import { Icon } from "@/components/ui/Icon";
import {
  activeDaySpan,
  consistency,
  lastSevenDayTrend,
  periodSummary,
  recentDailyStats,
  studyStreak,
  subjectBreakdown,
  syllabusStats,
  targetProgress,
  taskStats,
  totalStudyMinutes,
} from "@/lib/analytics";
import { addDays, dateKey, dateKeyFromIso, daysBetween, formatDateKey, formatDuration } from "@/lib/dates";
import { getPlanSuggestions } from "@/lib/db/repository";
import { quoteForDate } from "@/lib/seed";
import { readWorkspace } from "@/lib/server";
import type { StudyLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

const LEVEL_LABEL: Record<StudyLevel, string> = {
  beginner: "Building fundamentals",
  intermediate: "Closing the gaps",
  advanced: "Exam mode",
};

function greeting(hour: number): string {
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const db = await readWorkspace();

  const { profile, subjects, chapters, tasks, sessions, exams, commits } = db;
  const today = dateKey(new Date());
  const summary = periodSummary(sessions, today);
  const targets = targetProgress(sessions, subjects, profile.dailyTargets, today);
  const streak = studyStreak(sessions, today);
  const syllabus = syllabusStats(chapters);
  const taskSummary = taskStats(tasks, today);
  const breakdown = subjectBreakdown(subjects, chapters, sessions);
  const trend = lastSevenDayTrend(sessions, today);
  const consistency30 = consistency(sessions, addDays(today, -29), today);
  const recent = recentDailyStats(sessions, today, 14);
  const plan = getPlanSuggestions(db, today).slice(0, 4);
  const quote = quoteForDate(today);
  const totalHours = totalStudyMinutes(sessions) / 60;
  const averagePerDay = totalStudyMinutes(sessions) / activeDaySpan(sessions, today);
  const commit = commits.find((entry) => entry.dateKey === today) ?? null;

  const upcomingExams = exams
    .filter((exam) => exam.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const nextExam = upcomingExams[0] ?? null;
  const profileExamDate =
    profile.targetExamDate && profile.targetExamDate >= today ? profile.targetExamDate : null;
  const countdown = nextExam
    ? { label: nextExam.title, date: nextExam.date }
    : profileExamDate
      ? { label: "Target exam", date: profileExamDate }
      : null;
  const daysLeft = countdown ? Math.max(0, daysBetween(today, countdown.date)) : null;

  const urgentTasks = tasks
    .filter(
      (task) =>
        task.dueDate <= today &&
        (task.status === "pending" ||
          (task.status === "completed" &&
            task.completedAt !== null &&
            dateKeyFromIso(task.completedAt) === today)),
    )
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
      const overdueA = a.dueDate < today ? 0 : 1;
      const overdueB = b.dueDate < today ? 0 : 1;
      if (overdueA !== overdueB) return overdueA - overdueB;
      const weight = { high: 0, medium: 1, low: 2 } as const;
      if (weight[a.priority] !== weight[b.priority]) return weight[a.priority] - weight[b.priority];
      return a.dueDate.localeCompare(b.dueDate);
    })
    .slice(0, 8);

  const preview = {
    minutes: Math.round(targets.minutes),
    questions: Math.round(targets.questions),
    tasksCompleted: tasks.filter(
      (task) => task.completedAt && dateKeyFromIso(task.completedAt) === today,
    ).length,
    chaptersCompleted: chapters.filter(
      (chapter) => chapter.completedAt && dateKeyFromIso(chapter.completedAt) === today,
    ).length,
  };

  const maxRecent = Math.max(60, ...recent.map((day) => day.minutes));
  const weekday = new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(new Date());
  const greetingText = greeting(new Date().getHours());

  return (
    <main className="page">
      <div className="container">
        <section className="hero">
          <div className="hero-content">
            <div className="grid-2" style={{ alignItems: "stretch" }}>
              <div className="stack hero-copy" style={{ gap: 18 }}>
                <div className="row wrap" style={{ gap: 8 }}>
                  <span className="badge badge-yellow">{LEVEL_LABEL[profile.level]}</span>
                  <span className="chip">
                    <Icon name="flame" size={12} />
                    {streak.current}-day streak
                  </span>
                  <span className="chip">{weekday}</span>
                </div>

                <div>
                  <h1 className="page-title">
                    {greetingText}
                    {profile.name ? `, ${profile.name.split(" ")[0]}` : ""}.
                  </h1>
                  <p className="lead mt-xs">
                    {targets.achieved
                      ? "Today's targets are complete."
                      : `${formatDuration(Math.max(0, targets.targetMinutes - targets.minutes))} of focused study left to reach today's target.`}
                  </p>
                </div>

                <blockquote className="quote">
                  &ldquo;{quote.text}&rdquo;
                  <span className="quote-author">— {quote.author}</span>
                </blockquote>

                <div>
                  <div className="progress-row">
                    <span>
                      <strong>{formatDuration(targets.minutes)}</strong>{" "}
                      of {formatDuration(targets.targetMinutes)}
                    </span>
                    <span>{targets.minutesPercent}%</span>
                  </div>
                  <div className="progress" style={{ height: 10 }}>
                    <div
                      className="progress-fill yellow"
                      style={{ width: `${targets.minutesPercent}%` }}
                    />
                  </div>
                  <div className="row wrap mt-xs" style={{ gap: 14 }}>
                    <span className="tiny muted">
                      {targets.questions} / {targets.targetQuestions} practice questions
                    </span>
                    <span className="tiny muted">
                      {summary.week.minutes >= 1
                        ? `${formatDuration(summary.week.minutes)} this week`
                        : "No study logged this week yet"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="stack" style={{ gap: 28, justifyContent: "space-between" }}>
                <div className="card card-soft" style={{ padding: 24 }}>
                  <div className="between">
                    <span className="eyebrow">Countdown</span>
                    <Icon name="calendar" size={15} style={{ color: "var(--muted)" }} />
                  </div>
                  {daysLeft !== null && countdown ? (
                    <>
                      <div className="row" style={{ alignItems: "baseline", gap: 8, marginTop: 12 }}>
                        <span className="stat-value" style={{ fontSize: 64, lineHeight: 1 }}>
                          {daysLeft}
                        </span>
                        <span className="small muted">{daysLeft === 1 ? "day left" : "days left"}</span>
                      </div>
                      <p className="small body-strong truncate" title={countdown.label}>
                        {countdown.label}
                      </p>
                      <p className="tiny muted">{formatDateKey(countdown.date, "long")}</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-sm small muted">
                        Add an exam date to see a live countdown here.
                      </p>
                      <Link prefetch={false} href="/exams" className="btn btn-secondary btn-sm mt-sm">
                        Add exam date
                      </Link>
                    </>
                  )}
                </div>

                <div className="card card-soft" style={{ padding: 20 }}>
                  <div className="grid-2" style={{ gap: 16 }}>
                    <div>
                      <div className="tiny muted">This week</div>
                      <div className="stat-value" style={{ fontSize: 22 }}>
                        {formatDuration(summary.week.minutes)}
                      </div>
                    </div>
                    <div>
                      <div className="tiny muted">Consistency (30d)</div>
                      <div className="stat-value" style={{ fontSize: 22 }}>
                        {consistency30.rate}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="grid-4 mt-lg">
          <div className="card card-tight">
            <div className="between">
              <span className="eyebrow">Today</span>
              <Icon name="clock" size={15} style={{ color: "var(--primary)" }} />
            </div>
            <div className="row mt-xs" style={{ alignItems: "baseline", gap: 6 }}>
              <span className="stat-value">{Math.round(targets.minutes)}</span>
              <span className="small muted">min</span>
            </div>
            <p className="stat-label">Focused study</p>
            <p className="tiny muted mt-xs">
              {summary.today.sessions} session{summary.today.sessions === 1 ? "" : "s"} logged
            </p>
          </div>

          <div className="card card-tight">
            <div className="between">
              <span className="eyebrow">Streak</span>
              <Icon name="flame" size={15} style={{ color: "var(--primary)" }} />
            </div>
            <div className="mt-xs row" style={{ alignItems: "baseline", gap: 6 }}>
              <span className="stat-value">{streak.current}</span>
              <span className="small muted">days</span>
            </div>
            <p className="stat-label">Best: {streak.best} days</p>
            <p className="tiny muted mt-xs">
              {streak.current === 0
                ? "One session today starts the streak."
                : "Log a session today to keep it moving."}
            </p>
          </div>

          <div className="card card-tight">
            <div className="between">
              <span className="eyebrow">Syllabus</span>
              <Icon name="book" size={15} style={{ color: "var(--primary)" }} />
            </div>
            <div className="mt-xs row" style={{ alignItems: "baseline", gap: 4 }}>
              <span className="stat-value">{syllabus.progress}</span>
              <span className="small muted">%</span>
            </div>
            <p className="stat-label">
              {syllabus.completed} / {syllabus.total} chapters done
            </p>
            <div className="progress mt-xs" style={{ height: 6 }}>
              <div className="progress-fill" style={{ width: `${syllabus.progress}%` }} />
            </div>
          </div>

          <div className="card card-tight">
            <div className="between">
              <span className="eyebrow">Tasks</span>
              <Icon name="tasks" size={15} style={{ color: "var(--primary)" }} />
            </div>
            <div className="mt-xs row" style={{ alignItems: "baseline", gap: 4 }}>
              <span className="stat-value">{taskSummary.pending}</span>
              <span className="small muted">open</span>
            </div>
            <p className="stat-label">
              {taskSummary.overdue > 0
                ? `${taskSummary.overdue} overdue`
                : taskSummary.dueToday > 0
                  ? `${taskSummary.dueToday} due today`
                  : "Nothing overdue"}
            </p>
            <p className="tiny muted mt-xs">{taskSummary.completionRate}% all-time completion</p>
          </div>
        </section>

        <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.55fr) minmax(0, 1fr)" }}>
          <div className="stack" style={{ gap: 18 }}>
            <TodayTasks tasks={urgentTasks} subjects={subjects} today={today} />

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Subject progress</h2>
                  <p className="card-sub">Syllabus completion and recorded time per subject.</p>
                </div>
                <Link prefetch={false} href="/subjects" className="btn btn-secondary btn-sm">
                  Manage
                </Link>
              </div>
              {breakdown.length === 0 ? (
                <div className="empty">
                  <strong>No subjects yet.</strong>
                  <span className="small">Add your first subject to begin tracking.</span>
                  <Link prefetch={false} href="/subjects" className="btn btn-primary btn-sm mt-sm">
                    Add subject
                  </Link>
                </div>
              ) : (
                <div className="stack" style={{ gap: 14 }}>
                  {breakdown
                    .slice()
                    .sort((a, b) => b.progress - a.progress)
                    .map((item) => (
                      <Link prefetch={false}
                        key={item.subject.id}
                        href={`/subjects/${item.subject.id}`}
                        className="stack"
                        style={{ gap: 6 }}
                      >
                        <div className="between">
                          <span className="row" style={{ gap: 8 }}>
                            <span className="dot" style={{ background: item.subject.color }} />
                            <span style={{ fontSize: 14, fontWeight: 500 }}>{item.subject.name}</span>
                          </span>
                          <span className="small muted">
                            {item.progress}% · {item.completedChapters}/{item.chapters} ch
                          </span>
                        </div>
                        <div className="progress" style={{ height: 7 }}>
                          <div
                            className="progress-fill"
                            style={{
                              width: `${item.progress}%`,
                              background: `linear-gradient(90deg, ${item.subject.color}66, ${item.subject.color})`,
                            }}
                          />
                        </div>
                        <span className="tiny muted">{formatDuration(item.minutes)} recorded</span>
                      </Link>
                    ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Last 14 days</h2>
                  <p className="card-sub">Study minutes recorded each day.</p>
                </div>
                <Link prefetch={false} href="/analytics" className="btn btn-secondary btn-sm">
                  Analytics
                </Link>
              </div>
              {sessions.length === 0 ? (
                <div className="empty">
                  <strong>No study data yet.</strong>
                  <span className="small">Start the timer or log a past session.</span>
                  <Link prefetch={false} href="/timer" className="btn btn-primary btn-sm mt-sm">
                    Start studying
                  </Link>
                </div>
              ) : (
                <>
                  <div className="bar-chart" role="img" aria-label="Daily study minutes for the last 14 days">
                    {recent.map((day) => {
                      const height = day.minutes > 0 ? Math.max(6, (day.minutes / maxRecent) * 100) : 2;
                      return (
                        <div
                          key={day.key}
                          className={`bar${day.key === today ? " today" : ""}`}
                          style={{ height: `${height}%` }}
                          title={`${formatDateKey(day.key)} — ${formatDuration(day.minutes)}`}
                        />
                      );
                    })}
                  </div>
                  <div className="row mt-xs" style={{ gap: 0 }}>
                    {recent.map((day, index) => (
                      <span key={day.key} className="bar-label grow" style={{ flex: 1 }}>
                        {index % 2 === 0 ? day.key.slice(8) : ""}
                      </span>
                    ))}
                  </div>
                  <div className="between mt-sm">
                    <span className="tiny muted">Peak day: {formatDuration(maxRecent)}</span>
                    <span className="tiny muted">
                      {recent.reduce((sum, day) => sum + day.minutes, 0) >= 1
                        ? `${formatDuration(recent.reduce((sum, day) => sum + day.minutes, 0))} in 14 days`
                        : "No minutes logged"}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <CommitCard
              todayKey={today}
              commit={commit}
              preview={{
                minutes: preview.minutes,
                questions: preview.questions,
                tasksCompleted: preview.tasksCompleted,
                chaptersCompleted: preview.chaptersCompleted,
              }}
            />

            <PlanQuick suggestions={plan} />

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Upcoming exams</h2>
                  <p className="card-sub">Nearest deadlines first.</p>
                </div>
                <Link prefetch={false} href="/exams" className="btn btn-secondary btn-sm">
                  Open
                </Link>
              </div>
              {upcomingExams.length === 0 ? (
                <div className="empty" style={{ padding: "22px 14px" }}>
                  <strong>No exams scheduled.</strong>
                  <span className="small">Add one to start a countdown.</span>
                </div>
              ) : (
                <div>
                  {upcomingExams.slice(0, 4).map((exam) => {
                    const days = daysBetween(today, exam.date);
                    const subject = subjects.find((item) => item.id === exam.subjectId);
                    return (
                      <div key={exam.id} className="list-row" style={{ alignItems: "center" }}>
                        <div className="grow">
                          <div className="row wrap" style={{ gap: 6 }}>
                            <span style={{ fontSize: 14, fontWeight: 500 }}>{exam.title}</span>
                            {subject ? (
                              <span className="dot" style={{ background: subject.color, width: 6, height: 6 }} />
                            ) : null}
                          </div>
                          <div className="tiny muted mt-xs">
                            {formatDateKey(exam.date, "long")}
                            {exam.startTime ? ` · ${exam.startTime}` : ""}
                          </div>
                        </div>
                        <span className={`badge ${days <= 3 ? "badge-yellow" : "badge-blue"}`}>
                          {days === 0 ? "Today" : days === 1 ? "Tomorrow" : `${days}d`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Daily subject targets</h2>
                  <p className="card-sub">The minimums you set for yourself.</p>
                </div>
                <Link prefetch={false} href="/settings" className="icon-btn" aria-label="Edit daily targets">
                  <Icon name="settings" size={15} />
                </Link>
              </div>
              {targets.subjectTargets.length === 0 ? (
                <p className="small muted">
                  No per-subject targets set. Add them in settings to see a breakdown here.
                </p>
              ) : (
                <div className="stack" style={{ gap: 12 }}>
                  {targets.subjectTargets.map((item) => (
                    <div key={item.subject.id}>
                      <div className="between tiny">
                        <span className="row" style={{ gap: 6 }}>
                          <span className="dot" style={{ background: item.subject.color, width: 6, height: 6 }} />
                          {item.subject.name}
                        </span>
                        <span className="muted">
                          {Math.round(item.minutes)} / {item.targetMinutes} min
                          {item.targetQuestions > 0
                            ? ` · ${item.questions}/${item.targetQuestions} q`
                            : ""}
                        </span>
                      </div>
                      <div className="progress mt-xs" style={{ height: 6 }}>
                        <div
                          className="progress-fill"
                          style={{
                            width: `${item.percent}%`,
                            background: `linear-gradient(90deg, ${item.subject.color}66, ${item.subject.color})`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="between">
                <span className="eyebrow">Study profile</span>
              </div>
              <div className="row mt-sm" style={{ alignItems: "baseline", gap: 6 }}>
                <span className="stat-value" style={{ fontSize: 36 }}>
                  {totalHours.toFixed(1)}
                </span>
                <span className="small muted">hours all-time</span>
              </div>
              <div className="grid-2 mt-sm" style={{ gap: 10 }}>
                <div>
                  <div className="tiny muted">Avg / active day</div>
                  <div className="body-strong" style={{ fontWeight: 600 }}>
                    {formatDuration(averagePerDay)}
                  </div>
                </div>
                <div>
                  <div className="tiny muted">7-day trend</div>
                  <div className="body-strong" style={{ fontWeight: 600 }}>
                    {trend.direction === "new"
                      ? "First week"
                      : trend.changePercent === null
                        ? "—"
                        : `${trend.changePercent > 0 ? "+" : ""}${trend.changePercent}%`}
                  </div>
                </div>
                <div>
                  <div className="tiny muted">Days studied (30d)</div>
                  <div className="body-strong" style={{ fontWeight: 600 }}>
                    {consistency30.daysStudied} / {consistency30.days}
                  </div>
                </div>
                <div>
                  <div className="tiny muted">Syllabus done</div>
                  <div className="body-strong" style={{ fontWeight: 600 }}>
                    {syllabus.progress}%
                  </div>
                </div>
              </div>
              <div className="divider" />
              <p className="tiny muted">
                {subjects.length} subject{subjects.length === 1 ? "" : "s"} ·{" "}
                {sessions.length} logged session{sessions.length === 1 ? "" : "s"} ·{" "}
                {tasks.length} task{tasks.length === 1 ? "" : "s"}
              </p>
            </div>

            {subjects.length > 0 && syllabus.total > 0 ? (
              <div className="card card-tight">
                <div className="between">
                  <span className="small body-strong">Next chapter</span>
                  <Link prefetch={false} href="/plan" className="tiny" style={{ color: "var(--accent-blue)" }}>
                    Plan →
                  </Link>
                </div>
                <p className="tiny muted mt-xs">
                  {(() => {
                    const inProgress = chapters.find((chapter) => chapter.status === "in_progress");
                    if (inProgress) return `Finish “${inProgress.name}” before starting something new.`;
                    const next = chapters
                      .slice()
                      .sort((a, b) => a.order - b.order)
                      .find((chapter) => chapter.status === "not_started");
                    return next
                      ? `Start “${next.name}” in ${
                          subjects.find((subject) => subject.id === next.subjectId)?.name ?? "your syllabus"
                        }.`
                      : "Every chapter is complete. Shift to revision and self-tests.";
                  })()}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      {!profile.setupComplete ? <OnboardingDialog initialName={profile.name} /> : null}
    </main>
  );
}
