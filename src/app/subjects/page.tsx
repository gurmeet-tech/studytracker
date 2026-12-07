import { redirect } from "next/navigation";
import { SubjectsWorkspace, type SubjectStat } from "@/components/subjects/SubjectsWorkspace";
import { subjectBreakdown } from "@/lib/analytics";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function SubjectsPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const breakdown = subjectBreakdown(db.subjects, db.chapters, db.sessions);
  const stats: Record<string, SubjectStat> = {};
  for (const item of breakdown) {
    stats[item.subject.id] = {
      chapters: item.chapters,
      completed: item.completedChapters,
      progress: item.progress,
      minutes: item.minutes,
      sessions: db.sessions.filter((session) => session.subjectId === item.subject.id).length,
    };
  }

  return (
    <main className="page">
      <div className="container">
        <SubjectsWorkspace subjects={db.subjects} stats={stats} />
      </div>
    </main>
  );
}
