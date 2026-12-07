import Link from "next/link";
import { redirect } from "next/navigation";
import {
  activeDaySpan,
  consistency,
  dailyStats,
  lastSevenDayTrend,
  periodSummary,
  studyStreak,
  subjectBreakdown,
  syllabusStats,
  taskStats,
  totalStudyMinutes,
  totalsForRange,
} from "@/lib/analytics";
import {
  addDays,
  dateKey,
  endOfMonth,
  formatDateKey,
  formatDuration,
  startOfMonth,
} from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const today = dateKey(new Date());
  const sessions = db.sessions;
  const last30 = dailyStats(sessions, addDays(today, -29), today);
  const totals30 = totalsForRange(sessions, addDays(today, -29), today);
  const allMinutes = totalStudyMinutes(sessions);
  const streak = studyStreak(sessions, today);
  const consistency30 = consistency(sessions, addDays(today, -29), today);
  const taskSummary = taskStats(db.tasks, today);
  const syllabus = syllabusStats(db.chapters);
  const breakdown = subjectBreakdown(db.subjects, db.chapters, sessions);
  const trend = lastSevenDayTrend(sessions, today);
  const summary = periodSummary(sessions, today);
  const monthTotals = totalsForRange(sessions, startOfMonth(today), endOfMonth(today));
  const averagePerDay = allMinutes / activeDaySpan(sessions, today);
  const averageSession = sessions.length > 0 ? allMinutes / sessions.length : 0;
  const maxDay = last30.reduce(
    (best, day) => (day.minutes > best.minutes ? day : best),
    last30[0] ?? { key: today, minutes: 0, questions: 0, sessions: 0 },
  );
  const targetHitDays = last30.filter(
    (day) => db.profile.dailyTargets.totalMinutes > 0 && day.minutes >= db.profile.dailyTargets.totalMinutes,
  ).length;
  const maxBar = Math.max(60, ...last30.map((day) => day.minutes));
  const attempts = db.quizAttempts;
  const overallAccuracy =
    attempts.length > 0
      ? Math.round(
          (attempts.reduce((sum, attempt) => sum + attempt.correct, 0) /
            attempts.reduce((sum, attempt) => sum + Math.max(1, attempt.total), 0)) *
            100,
        )
      : null;
  const commits = [...db.commits].sort((a, b) => b.dateKey.localeCompare(a.dateKey)).slice(0, 7);

  const distributionTotal = breakdown.reduce((sum, item) => sum + item.minutes, 0);
  const hasData = sessions.length > 0;

  return (
    <main className="page">
      <div className="container">
        <div className="between wrap">
          <div>
            <h1 className="page-title">Analytics</h1>
            <p className="lead mt-xs">
              Study time, task completion and syllabus progress calculated from your saved records.
            </p>
          </div>
          <span className="badge">
            {sessions.length} sessions · {db.commits.length} daily close-outs
          </span>
        </div>

        {!hasData ? (
          <div className="empty mt-lg">
            <strong>No study data yet.</strong>
            <span className="small">
              Start a focus session or log a past one. This page will populate from your records.
            </span>
            <div className="row mt-sm" style={{ justifyContent: "center" }}>
              <Link href="/timer" className="btn btn-primary btn-sm">
                Start studying
              </Link>
              <Link href="/tasks" className="btn btn-secondary btn-sm">
                Plan tasks
              </Link>
            </div>
          </div>
        ) : null}

        <div className="grid-4 mt-lg">
          <div className="card card-tight">
            <span className="eyebrow">All-time</span>
            <div className="row mt-xs" style={{ alignItems: "baseline", gap: 5 }}>
              <span className="stat-value" style={{ fontSize: 34 }}>
                {(allMinutes / 60).toFixed(1)}
              </span>
              <span className="small muted">hours</span>
            </div>
            <p className="tiny muted mt-xs">
              {formatDuration(allMinutes)} across {sessions.length} sessions
            </p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">Average day</span>
            <div className="mt-xs" style={{ fontSize: 34, fontWeight: 700, letterSpacing: "-1.2px" }}>
              {formatDuration(averagePerDay)}
            </div>
            <p className="tiny muted mt-xs">Avg session {formatDuration(averageSession)}</p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">Current streak</span>
            <div className="row mt-xs" style={{ alignItems: "baseline", gap: 5 }}>
              <span className="stat-value" style={{ fontSize: 34 }}>
                {streak.current}
              </span>
              <span className="small muted">days</span>
            </div>
            <p className="tiny muted mt-xs">Best streak: {streak.best} days</p>
          </div>
          <div className="card card-tight">
            <span className="eyebrow">30-day consistency</span>
            <div className="row mt-xs" style={{ alignItems: "baseline", gap: 4 }}>
              <span className="stat-value" style={{ fontSize: 34 }}>
                {consistency30.rate}
              </span>
              <span className="small muted">%</span>
            </div>
            <p className="tiny muted mt-xs">
              {consistency30.daysStudied} of {consistency30.days} days studied
            </p>
          </div>
        </div>

        <div className="grid-2 mt-lg" style={{ gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 1fr)" }}>
          <div className="stack" style={{ gap: 18 }}>
            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Daily study minutes · last 30 days</h2>
                  <p className="card-sub">
                    {formatDuration(totals30.minutes)} total · {totals30.questions} questions · best
                    day {maxDay.minutes >= 1 ? `${formatDateKey(maxDay.key)} (${formatDuration(maxDay.minutes)})` : "—"}
                  </p>
                </div>
                <span className="badge badge-blue">
                  {trend.direction === "new"
                    ? "First active week"
                    : trend.changePercent === null
                      ? "No change"
                      : `${trend.changePercent > 0 ? "+" : ""}${trend.changePercent}% 7d`}
                </span>
              </div>
              <div className="bar-chart" style={{ height: 190 }} role="img" aria-label="Study minutes for the last 30 days">
                {last30.map((day) => {
                  const height = day.minutes > 0 ? Math.max(4, (day.minutes / maxBar) * 100) : 2;
                  return (
                    <div
                      key={day.key}
                      className={`bar${day.key === today ? " today" : ""}`}
                      style={{ height: `${height}%` }}
                      title={`${formatDateKey(day.key)} · ${formatDuration(day.minutes)} · ${day.sessions} sessions`}
                    />
                  );
                })}
              </div>
              <div className="row" style={{ gap: 0 }}>
                {last30.map((day, index) => (
                  <span key={day.key} className="bar-label" style={{ flex: 1 }}>
                    {index % 5 === 0 ? day.key.slice(8) : ""}
                  </span>
                ))}
              </div>
              <div className="between mt-sm">
                <span className="tiny muted">
                  {targetHitDays} day{targetHitDays === 1 ? "" : "s"} hit your{" "}
                  {formatDuration(db.profile.dailyTargets.totalMinutes)} target
                </span>
                <span className="tiny muted">Peak scale {formatDuration(maxBar)}</span>
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Subject distribution</h2>
                  <p className="card-sub">
                    {distributionTotal > 0
                      ? `${formatDuration(distributionTotal)} recorded across ${breakdown.length} subjects.`
                      : "No subject time recorded yet."}
                  </p>
                </div>
                <Link href="/subjects" className="btn btn-secondary btn-sm">
                  Subjects
                </Link>
              </div>
              <div className="stack" style={{ gap: 14 }}>
                {breakdown
                  .slice()
                  .sort((a, b) => b.minutes - a.minutes)
                  .map((item) => {
                    const share = distributionTotal > 0 ? Math.round((item.minutes / distributionTotal) * 100) : 0;
                    return (
                      <div key={item.subject.id}>
                        <div className="between tiny" style={{ marginBottom: 5 }}>
                          <span className="row" style={{ gap: 6 }}>
                            <span className="dot" style={{ background: item.subject.color, width: 7, height: 7 }} />
                            {item.subject.name}
                          </span>
                          <span className="muted">
                            {formatDuration(item.minutes)} · {share}% · syllabus {item.progress}%
                          </span>
                        </div>
                        <div className="progress" style={{ height: 7 }}>
                          <div
                            className="progress-fill"
                            style={{
                              width: `${share}%`,
                              background: `linear-gradient(90deg, ${item.subject.color}55, ${item.subject.color})`,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2 className="card-title">Daily close-out history</h2>
                  <p className="card-sub">Snapshots saved from the dashboard.</p>
                </div>
              </div>
              {commits.length === 0 ? (
                <p className="small muted">
                  No snapshots yet. Use Save snapshot on the dashboard to record a day.
                </p>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Study</th>
                      <th>Questions</th>
                      <th>Tasks</th>
                      <th>Chapters</th>
                    </tr>
                  </thead>
                  <tbody>
                    {commits.map((commit) => (
                      <tr key={commit.id}>
                        <td>{formatDateKey(commit.dateKey)}</td>
                        <td>{formatDuration(commit.minutes)}</td>
                        <td>{commit.questions}</td>
                        <td>{commit.tasksCompleted}</td>
                        <td>{commit.chaptersCompleted}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <div className="stack" style={{ gap: 18 }}>
            <div className="card">
              <h2 className="card-title">This period</h2>
              <div className="stack mt-sm" style={{ gap: 10 }}>
                <MetricRow label="Today" value={formatDuration(summary.today.minutes)} sub={`${summary.today.sessions} sessions`} />
                <MetricRow label="This week" value={formatDuration(summary.week.minutes)} sub={`${summary.week.sessions} sessions`} />
                <MetricRow label="This month" value={formatDuration(monthTotals.minutes)} sub={`${monthTotals.sessions} sessions`} />
                <MetricRow label="Questions this month" value={String(monthTotals.questions)} sub="Logged with sessions" />
              </div>
              <div className="divider" />
              <div className="between">
                <span className="small muted">7-day trend</span>
                <span className={`badge ${trend.direction === "up" ? "badge-green" : trend.direction === "down" ? "badge-red" : "badge"}`}>
                  {trend.direction === "new"
                    ? "First week"
                    : trend.changePercent === null
                      ? "Flat"
                      : `${trend.changePercent > 0 ? "+" : ""}${trend.changePercent}%`}
                </span>
              </div>
              <p className="tiny muted mt-xs">
                {formatDuration(trend.lastWeekMinutes)} last week → {formatDuration(trend.thisWeekMinutes)} in the
                last 7 days.
              </p>
            </div>

            <div className="card">
              <h2 className="card-title">Task completion</h2>
              <div className="row mt-sm" style={{ alignItems: "baseline", gap: 5 }}>
                <span className="stat-value">{taskSummary.completionRate}</span>
                <span className="small muted">%</span>
              </div>
              <div className="progress mt-xs" style={{ height: 8 }}>
                <div className="progress-fill green" style={{ width: `${taskSummary.completionRate}%` }} />
              </div>
              <div className="grid-2 mt-sm">
                <div>
                  <div className="tiny muted">Completed</div>
                  <div className="small body-strong">{taskSummary.completed}</div>
                </div>
                <div>
                  <div className="tiny muted">Pending</div>
                  <div className="small body-strong">{taskSummary.pending}</div>
                </div>
                <div>
                  <div className="tiny muted">Overdue</div>
                  <div className="small" style={{ color: taskSummary.overdue > 0 ? "var(--rose)" : undefined }}>
                    {taskSummary.overdue}
                  </div>
                </div>
                <div>
                  <div className="tiny muted">Due today</div>
                  <div className="small body-strong">{taskSummary.dueToday}</div>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Syllabus</h2>
              <div className="row mt-sm" style={{ alignItems: "baseline", gap: 4 }}>
                <span className="stat-value">{syllabus.progress}</span>
                <span className="small muted">%</span>
              </div>
              <div className="progress mt-xs" style={{ height: 8 }}>
                <div className="progress-fill" style={{ width: `${syllabus.progress}%` }} />
              </div>
              <div className="stack mt-sm" style={{ gap: 6 }}>
                <div className="between tiny">
                  <span className="muted">Completed</span>
                  <span>{syllabus.completed} / {syllabus.total}</span>
                </div>
                <div className="between tiny">
                  <span className="muted">In progress</span>
                  <span>{syllabus.inProgress}</span>
                </div>
                <div className="between tiny">
                  <span className="muted">Not started</span>
                  <span>{syllabus.notStarted}</span>
                </div>
              </div>
            </div>

            <div className="card">
              <h2 className="card-title">Self-test accuracy</h2>
              {overallAccuracy === null ? (
                <p className="small muted mt-xs">
                  No quiz attempts yet. Add questions in the{" "}
                  <Link href="/quiz" style={{ color: "var(--accent-blue)" }}>
                    quiz workspace
                  </Link>
                  .
                </p>
              ) : (
                <>
                  <div className="row mt-sm" style={{ alignItems: "baseline", gap: 4 }}>
                    <span className="stat-value">{overallAccuracy}</span>
                    <span className="small muted">%</span>
                  </div>
                  <p className="tiny muted mt-xs">
                    Based on {attempts.length} attempt{attempts.length === 1 ? "" : "s"}.
                  </p>
                  <div className="stack mt-sm" style={{ gap: 8 }}>
                    {attempts.slice(-5).reverse().map((attempt) => {
                      const subject = db.subjects.find((item) => item.id === attempt.subjectId);
                      return (
                        <div key={attempt.id} className="between tiny">
                          <span className="row" style={{ gap: 5 }}>
                            <span className="dot" style={{ background: subject?.color ?? "var(--muted)", width: 6, height: 6 }} />
                            {formatDateKey(attempt.dateKey)}
                          </span>
                          <span>
                            {attempt.correct}/{attempt.total}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

function MetricRow({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="between">
      <div>
        <div className="small body-strong">{label}</div>
        <div className="tiny muted">{sub}</div>
      </div>
      <div className="small body-strong">{value}</div>
    </div>
  );
}
