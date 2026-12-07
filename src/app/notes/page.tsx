import { redirect } from "next/navigation";
import { NotesWorkspace } from "@/components/notes/NotesWorkspace";
import { readWorkspace } from "@/lib/server";

export const dynamic = "force-dynamic";

export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const db = await readWorkspace();
  if (!db.profile.setupComplete) redirect("/");
  const { subject } = await searchParams;

  return (
    <main className="page">
      <div className="container">
        <NotesWorkspace
          notes={db.notes}
          subjects={db.subjects}
          chapters={db.chapters}
          initialSubjectId={subject && db.subjects.some((item) => item.id === subject) ? subject : undefined}
        />
      </div>
    </main>
  );
}
