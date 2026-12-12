import { redirect } from "next/navigation";
import { TimerWorkspace } from "@/components/timer/TimerWorkspace";
import { dateKey } from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function TimerPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; chapter?: string }>;
}) {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const params = await searchParams;
  const today = dateKey(new Date());
  const todaySessions = db.sessions.filter((session) => session.dateKey === today);
  const todayMinutes = todaySessions.reduce((sum, session) => sum + session.durationMs / 60_000, 0);
  const todayQuestions = todaySessions.reduce((sum, session) => sum + session.questionsSolved, 0);
  const sessions = [...db.sessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt)).slice(0, 60);

  return (
    <main className="page">
      <div className="container">
        <TimerWorkspace
          subjects={db.subjects}
          chapters={db.chapters}
          sessions={sessions}
          today={today}
          todayMinutes={todayMinutes}
          todayQuestions={todayQuestions}
          targetMinutes={db.profile.dailyTargets.totalMinutes}
          targetQuestions={db.profile.dailyTargets.questionsTotal}
          initialSubjectId={params.subject}
          initialChapterId={params.chapter}
        />
      </div>
    </main>
  );
}
