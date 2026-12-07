import { redirect } from "next/navigation";
import { ExamsWorkspace } from "@/components/exams/ExamsWorkspace";
import { syllabusForSubject } from "@/lib/analytics";
import { dateKey } from "@/lib/dates";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function ExamsPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  const progress: Record<string, number> = {};
  for (const subject of db.subjects) {
    progress[subject.id] = syllabusForSubject(subject.id, db.chapters).progress;
  }

  return (
    <main className="page">
      <div className="container">
        <ExamsWorkspace
          exams={db.exams}
          subjects={db.subjects}
          progress={progress}
          today={dateKey(new Date())}
        />
      </div>
    </main>
  );
}
