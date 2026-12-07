import { redirect } from "next/navigation";
import { SettingsWorkspace } from "@/components/settings/SettingsWorkspace";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");

  return (
    <main className="page">
      <div className="container">
        <SettingsWorkspace
          profile={db.profile}
          subjects={db.subjects}
          counts={{
            chapters: db.chapters.length,
            tasks: db.tasks.length,
            sessions: db.sessions.length,
            exams: db.exams.length,
            notes: db.notes.length,
            quizQuestions: db.quizQuestions.length,
            commits: db.commits.length,
          }}
        />
      </div>
    </main>
  );
}
